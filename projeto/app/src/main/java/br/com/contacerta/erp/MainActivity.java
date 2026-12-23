package br.com.contacerta.erp;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.drawable.Icon;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
import android.view.View;
import android.graphics.Insets;
import android.graphics.Color;
import android.os.Build;
import android.widget.FrameLayout;
import android.widget.Toast;
import com.chaquo.python.Python;
import org.json.JSONObject;
import java.io.*;
import java.util.concurrent.*;

public class MainActivity extends Activity {
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private WebView web;
    private File root;
    private String request;
    private int callback;
    private boolean selecting;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root=new File(getFilesDir(),"bases");root.mkdirs();
        web=new WebView(this);
        // Inset on the native container instead of WebView padding: never draw behind the status/navigation bars.
        FrameLayout content=new FrameLayout(this);content.setBackgroundColor(Color.rgb(15,28,52));
        content.addView(web,new FrameLayout.LayoutParams(-1,-1));
        getWindow().setStatusBarColor(Color.rgb(15,28,52));
        getWindow().setNavigationBarColor(Color.rgb(15,28,52));
        getWindow().getDecorView().setSystemUiVisibility(0);
        content.setOnApplyWindowInsetsListener((v,w)->{
            if(Build.VERSION.SDK_INT>=30){
                Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            }
            v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());
            return w.consumeSystemWindowInsets();
        });
        WebSettings settings=web.getSettings();
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(),"ERP");
        setContentView(content);content.requestApplyInsets();
        web.loadUrl("file:///android_asset/index.html");
    }
    private String execute(String json){
        return Python.getInstance().getModule("erp").callAttr("call",root.getAbsolutePath(),json).toString();
    }
    private boolean hasEmbedded() {
        try(InputStream in=getAssets().open("initial_db.zip")) {return true;}
        catch(IOException e){return false;}
    }
    private boolean hasBases() {
        File[] list=root.listFiles((dir,name)->name.matches("[a-f0-9]{32}\\.db"));
        return list!=null&&list.length>0;
    }
    private File snapshotMarker(){return new File(root,"snapshot_v061_seen");}
    private void markSnapshot() throws IOException {
        try(FileOutputStream out=new FileOutputStream(snapshotMarker())){out.write(1);}
    }
    private String importEmbedded() throws Exception {
        File file=new File(root,"entrada");
        try {
            try(InputStream in=getAssets().open("initial_db.zip");OutputStream out=new FileOutputStream(file)){transfer(in,out);}
            String result=execute("{\"op\":\"import\",\"label\":\"Cópia V052 do computador\"}");
            if(!new JSONObject(result).has("error"))markSnapshot();
            return result;
        } finally {file.delete();}
    }
    private String baseResult(String seededError) throws Exception {
        JSONObject state=new JSONObject(execute("{\"op\":\"bases\"}"));
        JSONObject data=state.optJSONObject("data");
        if(data!=null){data.put("embedded",hasEmbedded());data.put("embeddedPending",hasEmbedded()&&!snapshotMarker().exists());if(seededError!=null)data.put("seedError",seededError);}
        return state.toString();
    }
    private void reply(int n,String value){
        runOnUiThread(()->{ if(!isDestroyed()) web.evaluateJavascript("receive("+n+","+value+")",null); });
    }
    private void error(int n,String msg){reply(n,"{\"error\":"+JSONObject.quote(msg)+"}");}
    public final class Bridge {
        @JavascriptInterface public void shortcut(){
            runOnUiThread(()->{
                try{
                    ShortcutManager manager=getSystemService(ShortcutManager.class);
                    if(manager!=null && manager.isRequestPinShortcutSupported()){
                        String label=getString(R.string.nome);
                        Intent intent=new Intent(MainActivity.this,MainActivity.class)
                            .setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                        ShortcutInfo item=new ShortcutInfo.Builder(MainActivity.this,"contacerta_erp")
                            .setShortLabel(label).setLongLabel(label)
                            .setIcon(Icon.createWithResource(MainActivity.this,R.drawable.icone))
                            .setIntent(intent).build();
                        if(manager.requestPinShortcut(item,null))return;
                    }
                }catch(RuntimeException ignored){}
                Toast.makeText(MainActivity.this,"Na lista de aplicativos, segure o ícone do Conta Certa e arraste para a tela inicial.",Toast.LENGTH_LONG).show();
            });
        }
        @JavascriptInterface public void minimize(){runOnUiThread(()->moveTaskToBack(true));}
        @JavascriptInterface public void send(int n,String json){
            worker.execute(()->{
                try {
                    JSONObject p=new JSONObject(json);
                    String op=p.getString("op");
                    if(op.equals("bases")){
                        String seedError=null;
                        if(!hasBases() && hasEmbedded()){
                            try{JSONObject seeded=new JSONObject(importEmbedded());if(seeded.has("error"))seedError=seeded.getString("error");}
                            catch(Exception ex){seedError="Não foi possível abrir a cópia incluída: "+ex.getMessage();}
                        }
                        reply(n,baseResult(seedError));return;
                    }
                    if(op.equals("skipEmbedded")){markSnapshot();reply(n,baseResult(null));return;}
                    if(op.equals("embedded")){
                        if(!hasEmbedded()){error(n,"Não há uma base incluída neste APK.");return;}
                        JSONObject result=new JSONObject(importEmbedded());
                        reply(n,result.has("error")?result.toString():baseResult(null));return;
                    }
                    if(op.equals("import")||op.equals("ofx_import")){choose(n,json,null,null);return;}
                    String result=execute(json);
                    if((op.equals("backup")||op.equals("pdf"))&&!new JSONObject(result).has("error")){
                        boolean pdf=op.equals("pdf");
                        String title=pdf?p.getString("ref").replaceAll("[^a-zA-Z0-9_-]","_")+".pdf":"Conta_Certa_V061_"+System.currentTimeMillis()+".zip";
                        choose(n,json,pdf?"application/pdf":"application/zip",title);
                    } else reply(n,result);
                } catch(Exception e){error(n,"Não foi possível executar a operação. "+e.getMessage());}
            });
        }
    }
    private void choose(int n,String json,String type,String title){
        runOnUiThread(()->{
            if(selecting){error(n,"Conclua a seleção anterior.");return;}
            selecting=true;request=json;callback=n;
            try{
                Intent i=new Intent(type==null?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);i.setType(type==null?"*/*":type);
                if(title!=null)i.putExtra(Intent.EXTRA_TITLE,title);
                startActivityForResult(i,type==null?40:41);
            }catch(Exception e){selecting=false;error(n,"Seletor de arquivos indisponível.");}
        });
    }
    private void transfer(InputStream in,OutputStream out)throws IOException {
        byte[] buf=new byte[65536];long size=0;int n;
        while((n=in.read(buf))!=-1){
            size+=n;if(size>1100000000L)throw new IOException("Arquivo maior que 1 GB.");
            out.write(buf,0,n);
        }
        out.flush();
    }
    @Override protected void onActivityResult(int code,int status,Intent data){
        super.onActivityResult(code,status,data);
        if(!selecting)return;
        selecting=false;int n=callback;String json=request;
        if(status!=RESULT_OK||data==null||data.getData()==null){error(n,"Seleção cancelada. Nenhum arquivo transferido.");return;}
        worker.execute(()->{
            File file=new File(root,code==40?"entrada":"saida");
            try {
                if(code==40){
                    try(InputStream in=getContentResolver().openInputStream(data.getData());OutputStream out=new FileOutputStream(file)){transfer(in,out);}
                    reply(n,execute(json));
                }else{
                    try(InputStream in=new FileInputStream(file);OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){transfer(in,out);}
                    reply(n,"{\"data\":true}");
                }
            }catch(Exception e){error(n,"Falha de transferência. "+e.getMessage());}
            finally{file.delete();}
        });
    }
    @Override public void onBackPressed(){web.evaluateJavascript("voltar()",null);}
    @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}

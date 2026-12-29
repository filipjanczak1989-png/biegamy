package run.biegamy.nr04

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.os.SystemClock
import java.security.KeyStore
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.Mac

class Storage(ctx:Context):Db {
    private val sql=ctx.openOrCreateDatabase("nr04.db",Context.MODE_PRIVATE,null)
    init {
        sql.execSQL("PRAGMA synchronous=FULL")
        sql.rawQuery("PRAGMA secure_delete=ON",null).use{check(it.moveToFirst())}
    }
    override fun exec(sql:String,vararg args:String){
        if(args.isEmpty())this.sql.execSQL(sql) else this.sql.execSQL(sql,args)
    }
    override fun rows(sql:String,vararg args:String)=this.sql.rawQuery(sql,args).use{ c->
        buildList {while(c.moveToNext())add(List(c.columnCount){c.getString(it)})}
    }
    override fun <T> write(block:()->T):T {
        sql.beginTransaction()
        try {return block().also{sql.setTransactionSuccessful()}} finally{sql.endTransaction()}
    }
    fun close()=sql.close()
    @Synchronized fun journal(account:String):Journal {
        val ks=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
        fun key(alias:String,algo:String,mode:Int):SecretKey {
            (ks.getKey(alias,null) as? SecretKey)?.let{return it}
            check(rows("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sessions'").isEmpty() ||
                rows("SELECT 1 FROM sessions LIMIT 1").isEmpty())
            val spec=KeyGenParameterSpec.Builder(alias,mode).setKeySize(256)
            if(algo=="AES")spec.setBlockModes("GCM").setEncryptionPaddings("NoPadding")
            return KeyGenerator.getInstance(algo,"AndroidKeyStore").run{init(spec.build());generateKey()}
        }
        val mac=Mac.getInstance("HmacSHA256")
        mac.init(key("nr04.owner","HmacSHA256",KeyProperties.PURPOSE_SIGN))
        val owner=mac.doFinal(account.toByteArray()).joinToString(""){"%02x".format(it)}
        return Journal(this,Seal(key("nr04.data","AES",KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)),owner)
    }
}
fun now()=Stamp(SystemClock.elapsedRealtime(),System.currentTimeMillis())

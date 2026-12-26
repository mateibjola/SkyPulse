package app.claudevision.glasses

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.core.content.edit
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** What the app remembers. The API key is encrypted by a key that never leaves the phone's chip. */
class Settings(context: Context) {
  private val store = context.getSharedPreferences("settings", Context.MODE_PRIVATE)

  var apiKey: String?
    get() = store.getString(API_KEY, null)?.let { runCatching { decrypt(it) }.getOrNull() }
    set(value) = store.edit {
      if (value.isNullOrBlank()) remove(API_KEY) else putString(API_KEY, encrypt(value.trim()))
    }

  /** Stay connected while the glasses are worn, and answer only when called by name. */
  var alwaysOn: Boolean
    get() = store.getBoolean(ALWAYS_ON, false)
    set(value) = store.edit { putBoolean(ALWAYS_ON, value) }

  private fun encrypt(text: String): String {
    val cipher = Cipher.getInstance(CIPHER).apply { init(Cipher.ENCRYPT_MODE, secret()) }
    return Base64.encodeToString(cipher.iv + cipher.doFinal(text.toByteArray()), Base64.NO_WRAP)
  }

  private fun decrypt(text: String): String {
    val bytes = Base64.decode(text, Base64.NO_WRAP)
    val cipher = Cipher.getInstance(CIPHER)
    cipher.init(Cipher.DECRYPT_MODE, secret(), GCMParameterSpec(128, bytes, 0, IV_BYTES))
    return String(cipher.doFinal(bytes, IV_BYTES, bytes.size - IV_BYTES))
  }

  private fun secret(): SecretKey {
    val keys = KeyStore.getInstance(KEYSTORE).apply { load(null) }
    (keys.getKey(ALIAS, null) as? SecretKey)?.let { return it }
    val purposes = KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE).run {
      init(
          KeyGenParameterSpec.Builder(ALIAS, purposes)
              .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
              .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
              .build())
      generateKey()
    }
  }

  private companion object {
    const val API_KEY = "api_key"
    const val ALWAYS_ON = "always_on"
    const val ALIAS = "claude-vision"
    const val KEYSTORE = "AndroidKeyStore"
    const val CIPHER = "AES/GCM/NoPadding"
    const val IV_BYTES = 12
  }
}

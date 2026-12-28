package expo.modules.phonehint

import android.app.Activity
import com.google.android.gms.auth.api.identity.GetPhoneNumberHintIntentRequest
import com.google.android.gms.auth.api.identity.Identity
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val REQUEST_CODE = 48213

class PhoneHintModule : Module() {
  private var pending: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("PhoneHint")

    // Raqam tanlash oynasini ochadi. Bekor qilinsa yoki xato bo'lsa null qaytadi.
    AsyncFunction("getPhoneNumber") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null || pending != null) {
        promise.resolve(null)
        return@AsyncFunction
      }
      pending = promise

      val request = GetPhoneNumberHintIntentRequest.builder().build()
      Identity.getSignInClient(activity)
        .getPhoneNumberHintIntent(request)
        .addOnSuccessListener { intent ->
          try {
            activity.startIntentSenderForResult(intent.intentSender, REQUEST_CODE, null, 0, 0, 0)
          } catch (e: Exception) {
            finish(null)
          }
        }
        .addOnFailureListener { finish(null) }
    }

    OnActivityResult { activity, payload ->
      if (payload.requestCode != REQUEST_CODE) return@OnActivityResult
      val number = try {
        if (payload.resultCode == Activity.RESULT_OK) {
          Identity.getSignInClient(activity).getPhoneNumberFromIntent(payload.data)
        } else null
      } catch (e: Exception) {
        null
      }
      finish(number)
    }
  }

  private fun finish(value: String?) {
    pending?.resolve(value)
    pending = null
  }
}
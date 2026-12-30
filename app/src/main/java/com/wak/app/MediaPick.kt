package com.wak.app

import android.content.Context
import android.content.Intent
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickMultipleVisualMedia
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia

/** The gallery of Android (pictures in a grid, albums, many at once) when the page asks only for pictures or films. No access to the whole storage is needed. */
object MediaPick {
    enum class Kind { IMAGES, FILMS, BOTH }

    private val pictures = setOf("jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "avif", "bmp")
    private val films = setOf("mp4", "m4v", "mov", "3gp", "3gpp", "mkv", "webm")

    /** What the page accepts, or null when it also takes other files: then the file window opens as before. */
    fun kind(accept: Array<String>?): Kind? {
        val types = accept.orEmpty().flatMap { it.split(',') }.map { it.trim().lowercase() }.filter { it.isNotEmpty() }
        if (types.isEmpty()) return null
        var image = false; var film = false
        for (type in types) when {
            type.startsWith("image/") || type.startsWith(".") && type.drop(1) in pictures -> image = true
            type.startsWith("video/") || type.startsWith(".") && type.drop(1) in films -> film = true
            else -> return null
        }
        return if (image && film) Kind.BOTH else if (film) Kind.FILMS else Kind.IMAGES
    }

    fun intent(context: Context, kind: Kind, many: Boolean): Intent {
        val request = PickVisualMediaRequest(when (kind) {
            Kind.IMAGES -> PickVisualMedia.ImageOnly
            Kind.FILMS -> PickVisualMedia.VideoOnly
            Kind.BOTH -> PickVisualMedia.ImageAndVideo
        })
        if (!many) return PickVisualMedia().createIntent(context, request)
        // Numbers on the chosen pictures, as in WhatsApp; an Android that does not know this ignores it.
        return PickMultipleVisualMedia().createIntent(context, request).putExtra("android.provider.extra.PICK_IMAGES_IN_ORDER", true)
    }
}

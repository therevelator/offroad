package expo.modules.dashcamstorage

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import java.io.File
import java.io.FileOutputStream
import kotlin.math.min

/**
 * Miniatura pătrată a unei poze, pentru hartă. Poza se citește direct micșorată (inSampleSize): una de 50 MP
 * întreagă ar ocupa 200 MB de memorie. Rotirea din EXIF se aplică aici, fiindcă harta nu o știe.
 */
object PhotoThumb {
  fun run(input: String, output: String, size: Int): String {
    val fail = { IllegalArgumentException(L.tr("Nu pot citi poza", "Can't read the photo")) }
    val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(input, o)
    val short = min(o.outWidth, o.outHeight)
    if (short <= 0) throw fail()
    var sample = 1
    while (short / (sample * 2) >= size) sample *= 2
    val bmp = BitmapFactory.decodeFile(input, BitmapFactory.Options().apply { inSampleSize = sample }) ?: throw fail()
    val side = min(bmp.width, bmp.height)
    val m = Matrix().apply {
      postScale(size.toFloat() / side, size.toFloat() / side)
      postRotate(degrees(input))
    }
    val out = Bitmap.createBitmap(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, m, true)
    val file = File(output)
    file.parentFile?.mkdirs()
    // întâi alături: o închidere la jumătate nu lasă o miniatură ruptă cu numele bun
    val part = File("$output.part")
    FileOutputStream(part).use { out.compress(Bitmap.CompressFormat.JPEG, 80, it) }
    if (!part.renameTo(file)) throw IllegalStateException(output)
    if (out !== bmp) out.recycle()
    bmp.recycle()
    return output
  }

  private fun degrees(path: String): Float = try {
    when (ExifInterface(path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
      ExifInterface.ORIENTATION_ROTATE_90 -> 90f
      ExifInterface.ORIENTATION_ROTATE_180 -> 180f
      ExifInterface.ORIENTATION_ROTATE_270 -> 270f
      else -> 0f
    }
  } catch (_: Exception) {
    0f
  }
}

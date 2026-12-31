package expo.modules.dashcamstorage

import android.media.MediaCodecInfo
import android.media.MediaCodecList
import android.os.Build
import android.util.Log

/** Android sub 10 nu spune ce e hardware; acolo encoderele software se recunosc după nume. */
private fun isHardware(c: MediaCodecInfo): Boolean =
  if (Build.VERSION.SDK_INT >= 29) c.isHardwareAccelerated
  else !c.name.startsWith("OMX.google.", true) && !c.name.startsWith("c2.android.", true)

/** Encodere hardware care duc `width`×`height` la 30 cadre/s, ca MIME-uri. */
fun hardwareEncoders(width: Int, height: Int): List<String> {
  val long = maxOf(width, height)
  val short = minOf(width, height)
  // AV1 în MP4 se poate copia fără re-encodare (clip fără sunet) abia de la Android 14
  val wanted = listOfNotNull("video/avc", "video/hevc", if (Build.VERSION.SDK_INT >= 34) "video/av01" else null)
  return try {
    val all = MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos.filter { it.isEncoder && isHardware(it) }
    wanted.filter { mime ->
      all.any { c ->
        c.supportedTypes.any { it.equals(mime, ignoreCase = true) } &&
          try {
            c.getCapabilitiesForType(mime).videoCapabilities?.areSizeAndRateSupported(long, short, 30.0) == true
          } catch (_: Exception) {
            false
          }
      }
    }
  } catch (e: Exception) {
    Log.w("DashCamCodec", "Lista de encodere nu se poate citi", e)
    emptyList()
  }
}

# TilesWala ProGuard Rules
-keepattributes *Annotation*
-keepclassmembers class com.devfordevs.tileswala.data.remote.** { *; }
-dontwarn kotlinx.serialization.**

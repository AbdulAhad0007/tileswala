const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

const KEEP_RULES = `
# TilesWala: Prevent R8 from stripping Room / WorkManager / Startup classes used by Google Mobile Ads
-keep class * extends androidx.room.RoomDatabase { *; }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.** { *; }
-keepclassmembers class * extends androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}
-keep class androidx.startup.** { *; }
-keep class com.google.android.gms.ads.** { *; }
`;

module.exports = function withWorkManagerProguard(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const proguardPath = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      if (fs.existsSync(proguardPath)) {
        const existing = fs.readFileSync(proguardPath, 'utf8');
        if (!existing.includes('androidx.work.impl.WorkDatabase_Impl')) {
          fs.writeFileSync(proguardPath, existing + '\n' + KEEP_RULES, 'utf8');
        }
      }
      return cfg;
    },
  ]);
};

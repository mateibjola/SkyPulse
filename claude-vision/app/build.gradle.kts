import java.util.Properties

plugins {
  alias(libs.plugins.android.application)
  alias(libs.plugins.kotlin.compose)
}

// Your Meta credentials, if you want them, live in local.properties and never in git.
// "0" is Meta's placeholder for Developer Mode.
val local =
    Properties().apply {
      rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
    }

android {
  namespace = "app.claudevision.glasses"
  compileSdk = 37

  defaultConfig {
    applicationId = "app.claudevision.glasses"
    minSdk = 31
    targetSdk = 36
    versionCode = 1
    versionName = "1.0"
    testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    manifestPlaceholders["mwdat_application_id"] = local.getProperty("mwdat_application_id", "0")
    manifestPlaceholders["mwdat_client_token"] = local.getProperty("mwdat_client_token", "0")
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  buildTypes {
    // What goes on a phone: not debuggable, so nothing else can reach into its storage. It is
    // signed with this computer's debug key, which is enough for installing it by hand.
    release { signingConfig = signingConfigs.getByName("debug") }
  }

  buildFeatures { compose = true }

  packaging {
    dex.useLegacyPackaging = true // Compressed: this gets downloaded to a phone.
    resources.excludes +=
        setOf(
            "META-INF/{AL2.0,LGPL2.1,DEPENDENCIES,INDEX.LIST,LICENSE*,NOTICE*}",
            "META-INF/versions/9/OSGI-INF/MANIFEST.MF",
        )
  }

  sourceSets["androidTest"].kotlin.directories += "../brain/src/fake/kotlin"
}

dependencies {
  implementation(project(":brain"))
  implementation(libs.coroutines.android)
  implementation(libs.mwdat.core)
  implementation(libs.mwdat.camera)
  implementation(libs.mwdat.speech)
  implementation(libs.androidx.core.ktx)
  implementation(libs.androidx.activity.compose)
  implementation(libs.androidx.lifecycle.runtime.compose)
  implementation(platform(libs.androidx.compose.bom))
  implementation(libs.androidx.compose.material3)
  debugImplementation(libs.mwdat.mockdevice)
  androidTestImplementation(libs.androidx.test.junit)
  androidTestImplementation(libs.androidx.test.runner)
  androidTestImplementation(libs.mockwebserver)
}

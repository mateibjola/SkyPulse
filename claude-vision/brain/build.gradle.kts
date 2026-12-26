import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins { alias(libs.plugins.kotlin.jvm) }

java {
  sourceCompatibility = JavaVersion.VERSION_17
  targetCompatibility = JavaVersion.VERSION_17
}

kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }

dependencies {
  api(libs.anthropic)
  api(libs.coroutines.core)
  testImplementation(libs.junit)
  testImplementation(libs.mockwebserver)
}

// The fake Claude server is shared with the app's on-device test.
kotlin { sourceSets["test"].kotlin.srcDir("src/fake/kotlin") }

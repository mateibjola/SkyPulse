package app.claudevision.glasses

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.flow.StateFlow

private val Colors =
    darkColorScheme(
        primary = Color(0xFFD97757),
        onPrimary = Color(0xFF1F1E1D),
        background = Color(0xFF1F1E1D),
        surface = Color(0xFF1F1E1D),
        surfaceVariant = Color(0xFF2E2C2A),
        onBackground = Color(0xFFF5F4EF),
        onSurface = Color(0xFFF5F4EF),
        onSurfaceVariant = Color(0xFFBFBAB0),
        error = Color(0xFFF2A08C),
    )

@Composable
fun Screen(
    state: StateFlow<AssistantState>,
    setup: Setup,
    alwaysOn: Boolean,
    onStart: () -> Unit,
    onStop: () -> Unit,
    onAlwaysOn: (Boolean) -> Unit,
    onBluetooth: () -> Unit,
    onConnect: () -> Unit,
    onMicrophone: () -> Unit,
    onCamera: () -> Unit,
    onKey: (String) -> Unit,
    onChangeKey: () -> Unit,
    onRemoveKey: () -> Unit,
    onGetKey: () -> Unit,
    onDeveloperCenter: () -> Unit,
) {
  val now by state.collectAsStateWithLifecycle()
  // Kept up here, where a failed check or a scroll can't wipe what was pasted.
  var key by remember(setup.key, setup.changingKey) { mutableStateOf("") }
  MaterialTheme(colorScheme = Colors) {
    Surface(Modifier.fillMaxSize(), color = Colors.background) {
      LazyColumn(
          Modifier.fillMaxSize().safeDrawingPadding().padding(horizontal = 20.dp),
          horizontalAlignment = Alignment.CenterHorizontally,
          verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        item {
          Orb(now.phase, now.paused, enabled = setup.done || now.phase != Phase.OFF) {
            if (now.phase == Phase.OFF) onStart() else onStop()
          }
        }
        (setup.problem ?: now.problem)?.let { problem ->
          item { Text(problem, color = Colors.error, textAlign = TextAlign.Center) }
        }
        if (!setup.done) {
          item { Step("Allow Bluetooth", setup.bluetooth, true, onBluetooth) }
          if (!setup.connected) item { MetaFirst(onDeveloperCenter) }
          item { Step("Connect your glasses", setup.connected, setup.bluetooth, onConnect) }
          item { Step("Allow the microphone", setup.microphone, setup.connected, onMicrophone) }
          item { Step("Allow the camera", setup.camera, setup.connected, onCamera) }
        }
        if (!setup.key || setup.changingKey) {
          item { KeyEntry(key, { key = it }, setup.checkingKey, { onKey(key) }, onGetKey) }
        }
        if (setup.done) item { AlwaysOn(alwaysOn, onAlwaysOn) }
        if (setup.key) {
          item {
            Row {
              TextButton(onChangeKey, enabled = !setup.checkingKey) {
                Text(if (setup.changingKey) "Keep my key" else "Change key")
              }
              TextButton(onRemoveKey, enabled = !setup.checkingKey) { Text("Remove key") }
            }
          }
        }
        items(now.lines.asReversed()) { Bubble(it) }
      }
    }
  }
}

@Composable
private fun Orb(phase: Phase, paused: Boolean, enabled: Boolean, onClick: () -> Unit) {
  val busy = phase != Phase.OFF
  val pulse by
      rememberInfiniteTransition(label = "pulse")
          .animateFloat(
              initialValue = 1f,
              targetValue = if (busy) 1.08f else 1f,
              animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse),
              label = "pulse",
          )
  val color by
      animateColorAsState(if (busy) Colors.primary else Colors.surfaceVariant, label = "color")
  Column(
      Modifier.fillMaxWidth().padding(top = 48.dp, bottom = 20.dp),
      horizontalAlignment = Alignment.CenterHorizontally,
      verticalArrangement = Arrangement.spacedBy(20.dp),
  ) {
    Box(
        Modifier.scale(pulse)
            .size(148.dp)
            .clip(CircleShape)
            .background(color)
            .clickable(enabled = enabled, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
      Icon(
          painterResource(R.drawable.ic_glasses),
          contentDescription = if (busy) "Stop" else "Start",
          Modifier.size(72.dp),
          tint = if (busy) Colors.onPrimary else Colors.onSurfaceVariant,
      )
    }
    Text(
        when {
          busy && paused -> "Paused. Tap the glasses."
          busy -> phase.label
          enabled -> "Tap to talk"
          else -> "Let's get you set up"
        },
        style = MaterialTheme.typography.titleLarge,
    )
  }
}

@Composable
private fun Step(title: String, done: Boolean, enabled: Boolean, onClick: () -> Unit) {
  Row(
      Modifier.card(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.SpaceBetween,
  ) {
    Text(title)
    Button(onClick, enabled = enabled && !done) { Text(if (done) "Done" else "Go") }
  }
}

/** What only the wearer can do, over at Meta, before the glasses will talk to this app. */
@Composable
private fun MetaFirst(onDeveloperCenter: () -> Unit) {
  Column(Modifier.card()) {
    Text("First, turn on Developer Mode")
    Text(
        "1. In Meta's Developer Center, verify your account and make your Meta account a test " +
            "account. Then add this app: package name app.claudevision.glasses, Camera and " +
            "Speech on, approval requested for Voice Invocations, spoken name \"Claude Vision\".\n" +
            "2. In the Meta AI app, open Settings > App Info, tap the version five times, and " +
            "switch on Developer Mode.",
        Modifier.padding(top = 4.dp),
        color = Colors.onSurfaceVariant,
        style = MaterialTheme.typography.bodySmall,
    )
    TextButton(onDeveloperCenter) { Text("Open Developer Center") }
  }
}

@Composable
private fun KeyEntry(
    key: String,
    onEdit: (String) -> Unit,
    checking: Boolean,
    onSave: () -> Unit,
    onGetKey: () -> Unit,
) {
  Column(Modifier.card(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
    OutlinedTextField(
        key,
        onEdit,
        Modifier.fillMaxWidth(),
        label = { Text("Claude API key") },
        singleLine = true,
        visualTransformation = PasswordVisualTransformation(),
    )
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
      TextButton(onGetKey) { Text("Get a key") }
      Button(onSave, enabled = key.isNotBlank() && !checking) {
        Text(if (checking) "Checking" else "Save")
      }
    }
  }
}

@Composable
private fun AlwaysOn(on: Boolean, onChange: (Boolean) -> Unit) {
  Row(
      Modifier.card(),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Column(Modifier.weight(1f)) {
      Text("Always on")
      Text(
          "Stays connected and answers when you say \"Claude\". Uses more battery.",
          color = Colors.onSurfaceVariant,
          style = MaterialTheme.typography.bodySmall,
      )
    }
    Switch(on, onChange)
  }
}

@Composable
private fun Bubble(line: Line) {
  Column(Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
    Text(
        if (line.fromClaude) "Claude" else "You",
        color = if (line.fromClaude) Colors.primary else Colors.onSurfaceVariant,
        style = MaterialTheme.typography.labelMedium,
    )
    Text(line.text)
  }
}

private fun Modifier.card() =
    fillMaxWidth()
        .clip(RoundedCornerShape(16.dp))
        .background(Colors.surfaceVariant)
        .padding(horizontal = 16.dp, vertical = 12.dp)

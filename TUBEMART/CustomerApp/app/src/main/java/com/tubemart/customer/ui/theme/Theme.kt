package com.tubemart.customer.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val PrimaryRed = Color(0xFFE53935)
val DeepRed = Color(0xFFB71C1C)
val PureWhite = Color(0xFFFFFFFF)
val DarkText = Color(0xFF171717)

private val TubeMartColorScheme = lightColorScheme(
    primary = PrimaryRed,
    onPrimary = PureWhite,
    secondary = DeepRed,
    onSecondary = PureWhite,
    background = PureWhite,
    onBackground = DarkText,
    surface = PureWhite,
    onSurface = DarkText,
)

@Composable
fun TubeMartCustomerTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = TubeMartColorScheme,
        content = content
    )
}

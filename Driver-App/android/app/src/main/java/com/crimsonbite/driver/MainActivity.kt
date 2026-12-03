package com.crimsonbite.driver

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(DriverPermissionsPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}


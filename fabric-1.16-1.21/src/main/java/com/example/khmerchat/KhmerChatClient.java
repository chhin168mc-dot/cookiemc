package com.example.khmerchat;

import net.fabricmc.api.ClientModInitializer;

public class KhmerChatClient implements ClientModInitializer {
    @Override
    public void onInitializeClient() {
        // Load the shaping table off the render thread to avoid a hitch on first Khmer text.
        Thread t = new Thread(KhmerShaper::load, "khmerchat-loader");
        t.setDaemon(true);
        t.start();
    }
}

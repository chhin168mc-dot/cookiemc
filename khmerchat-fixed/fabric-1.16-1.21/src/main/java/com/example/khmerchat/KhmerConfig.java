package com.example.khmerchat;

import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

/** Stores the Khmer text scale in config/khmerchat.properties. */
public final class KhmerConfig {
    public static final float MIN = 0.5f;
    public static final float MAX = 2.0f;
    /** Base font size (px) used when scale == 1.0. */
    public static final float BASE_SIZE = 10.0f;

    private static volatile float scale = 1.0f;
    private static volatile boolean loaded;

    private KhmerConfig() {}

    private static Path file() {
        return FabricLoader.getInstance().getConfigDir().resolve("khmerchat.properties");
    }

    private static float clamp(float v) {
        if (Float.isNaN(v)) return 1.0f;
        return Math.max(MIN, Math.min(MAX, v));
    }

    public static synchronized float getScale() {
        if (!loaded) {
            loaded = true;
            Path p = file();
            if (Files.exists(p)) {
                try (InputStream in = Files.newInputStream(p)) {
                    Properties props = new Properties();
                    props.load(in);
                    scale = clamp(Float.parseFloat(props.getProperty("scale", "1.0")));
                } catch (IOException | NumberFormatException ignored) {
                    scale = 1.0f;
                }
            }
        }
        return scale;
    }

    public static synchronized void setScale(float value) {
        loaded = true;
        scale = clamp(Math.round(value * 20f) / 20f);
    }

    public static synchronized void save() {
        Properties props = new Properties();
        props.setProperty("scale", Float.toString(scale));
        try {
            Files.createDirectories(file().getParent());
            try (OutputStream out = Files.newOutputStream(file())) {
                props.store(out, "Khmer Chat Font");
            }
        } catch (IOException ignored) {
        }
    }
}

package com.example.khmerchat;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.renderer.GlStateManager;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.client.renderer.texture.TextureManager;
import net.minecraft.client.settings.GameSettings;
import net.minecraft.util.ResourceLocation;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Map;

/** Draws Khmer runs with AWT textures; everything else stays vanilla. */
public class KhmerFontRenderer extends FontRenderer {
    private static final int SCALE = 4;      // oversampling
    private static final int HEIGHT = 16;    // texture height in GUI pixels
    private static final int BASELINE = 8;   // GUI pixels from the top of a line
    private static final int TOP = 3;        // room for marks above the line

    private final Font awt;
    private final Graphics2D measure = new BufferedImage(1, 1, BufferedImage.TYPE_INT_ARGB).createGraphics();
    private final Map<String, Run> cache = new LinkedHashMap<String, Run>(64, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Run> e) {
            if (size() <= 512) return false;
            e.getValue().texture.deleteGlTexture();
            return true;
        }
    };

    private static final class Run {
        DynamicTexture texture;
        int width;
    }

    public KhmerFontRenderer(GameSettings settings, ResourceLocation ascii, TextureManager textures) {
        super(settings, ascii, textures, false);
        try (InputStream in = KhmerFontRenderer.class.getResourceAsStream("/noto_sans_khmer_shaped.ttf")) {
            awt = Font.createFont(Font.TRUETYPE_FONT, in).deriveFont(9f * SCALE);
        } catch (Exception e) {
            throw new IllegalStateException("Khmer font could not be loaded", e);
        }
        measure.setFont(awt);
    }

    private static boolean isKhmer(char c) {
        return (c >= 0x1780 && c <= 0x17FF) || (c >= 0xEA00 && c <= 0xF8FF) || c == 0x200B;
    }

    private static boolean hasKhmer(String s) {
        for (int i = 0; i < s.length(); i++) if (isKhmer(s.charAt(i))) return true;
        return false;
    }

    private Run run(String s) {
        Run r = cache.get(s);
        if (r != null) return r;
        r = new Run();
        r.width = Math.max(0, (int) Math.ceil(measure.getFontMetrics().stringWidth(s) / (double) SCALE));
        BufferedImage img = new BufferedImage(Math.max(1, r.width * SCALE), HEIGHT * SCALE,
                BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setFont(awt);
        g.setColor(Color.WHITE);
        g.drawString(s, 0, (BASELINE + TOP) * SCALE);
        g.dispose();
        r.texture = new DynamicTexture(img);
        cache.put(s, r);
        return r;
    }

    /** Splits text into Khmer / non-Khmer runs, tracking colour codes. Returns the end x. */
    private float walk(String text, float x, float y, int color, boolean draw, boolean shadow) {
        String s = KhmerShaper.shape(text);
        String format = "";
        int rgb = color;
        int i = 0;
        while (i < s.length()) {
            if (s.charAt(i) == '\u00a7' && i + 1 < s.length()) {
                char code = Character.toLowerCase(s.charAt(i + 1));
                int idx = "0123456789abcdef".indexOf(code);
                if (idx >= 0) {
                    format = "\u00a7" + code;
                    rgb = (color & 0xFF000000) | getColorCode(code);
                } else if (code == 'r') {
                    format = "";
                    rgb = color;
                } else {
                    format += "\u00a7" + code;
                }
                i += 2;
                continue;
            }
            boolean khmer = isKhmer(s.charAt(i));
            int j = i + 1;
            while (j < s.length() && s.charAt(j) != '\u00a7' && isKhmer(s.charAt(j)) == khmer) j++;
            String part = s.substring(i, j);
            if (khmer) {
                Run r = run(part);
                if (draw) quad(r, x, y, rgb, shadow);
                x += r.width;
            } else {
                if (draw) super.drawString(format + part, x, y, color, shadow);
                x += super.getStringWidth(format + part);
            }
            i = j;
        }
        return x;
    }

    private void quad(Run r, float x, float y, int color, boolean shadow) {
        if (r.width == 0) return;
        float a = (color & 0xFC000000) == 0 ? 1f : (color >>> 24) / 255f;
        GlStateManager.enableTexture2D();
        GlStateManager.enableAlpha();
        GlStateManager.enableBlend();
        GlStateManager.bindTexture(r.texture.getGlTextureId());
        for (int pass = shadow ? 0 : 1; pass < 2; pass++) {
            float shade = pass == 0 ? 0.25f : 1f;
            float off = pass == 0 ? 1f : 0f;
            GlStateManager.color(((color >> 16) & 255) / 255f * shade,
                    ((color >> 8) & 255) / 255f * shade, (color & 255) / 255f * shade, a);
            GlStateManager.pushMatrix();
            GlStateManager.translate(x + off, y - TOP + off, 0f);
            Gui.drawModalRectWithCustomSizedTexture(0, 0, 0f, 0f, r.width, HEIGHT, r.width, HEIGHT);
            GlStateManager.popMatrix();
        }
        GlStateManager.color(1f, 1f, 1f, 1f);
    }

    @Override
    public int drawString(String text, float x, float y, int color, boolean shadow) {
        if (text == null || !hasKhmer(text)) return super.drawString(text, x, y, color, shadow);
        return (int) walk(text, x, y, color, true, shadow);
    }

    @Override
    public int getStringWidth(String text) {
        if (text == null || !hasKhmer(text)) return super.getStringWidth(text);
        return (int) walk(text, 0, 0, 0, false, false);
    }
}

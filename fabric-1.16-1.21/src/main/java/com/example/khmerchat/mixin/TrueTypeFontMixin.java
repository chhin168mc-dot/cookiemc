package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerConfig;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * Scales the bundled Khmer font. assets/minecraft/font/default.json declares our
 * TTF with the marker size 10.0625; only a font built with exactly that size is
 * rescaled, so other TTF fonts (resource packs, other mods) are untouched.
 */
@Mixin(targets = "net.minecraft.client.font.TrueTypeFont")
public abstract class TrueTypeFontMixin {
    @ModifyVariable(method = "<init>", at = @At("HEAD"), argsOnly = true, ordinal = 0, require = 0)
    private static float khmerchat$scaleSize(float size) {
        if (size == 10.0625f) {
            return KhmerConfig.BASE_SIZE * KhmerConfig.getScale();
        }
        return size;
    }
}

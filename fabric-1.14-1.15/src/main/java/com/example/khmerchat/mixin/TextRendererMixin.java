package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerShaper;
import net.minecraft.client.font.TextRenderer;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/** Shapes Khmer before 1.14 / 1.15 measures or draws a string. */
@Mixin(TextRenderer.class)
public abstract class TextRendererMixin {
    @ModifyVariable(
            method = {
                    "draw(Ljava/lang/String;FFI)I",
                    "drawWithShadow(Ljava/lang/String;FFI)I",
                    "getStringWidth(Ljava/lang/String;)I"
            },
            at = @At("HEAD"), argsOnly = true, ordinal = 0)
    private String khmerchat$shape(String text) {
        return KhmerShaper.shape(text);
    }
}

package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerShaper;
import net.minecraft.text.TextVisitFactory;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * 1.16–1.19.x: shape every string that goes through TextVisitFactory.
 * Method descriptors vary slightly across versions; require=0 keeps the
 * build working even when one overload is missing.
 */
@Mixin(TextVisitFactory.class)
public abstract class TextVisitFactoryMixin {
    @ModifyVariable(
            method = {
                    "visitFormatted(Ljava/lang/String;ILnet/minecraft/text/Style;Lnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    "visitFormatted(Ljava/lang/String;ILnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    "visitFormatted(Ljava/lang/String;Lnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    "visitForwards(Ljava/lang/String;Lnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z"
            },
            at = @At("HEAD"),
            argsOnly = true,
            ordinal = 0,
            require = 0)
    private static String khmerchat$shape(String text) {
        return KhmerShaper.shape(text);
    }
}

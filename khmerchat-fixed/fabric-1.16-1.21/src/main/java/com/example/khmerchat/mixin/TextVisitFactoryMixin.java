package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerShaper;
import net.minecraft.text.TextVisitFactory;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyVariable;

/**
 * Every string that Minecraft draws or measures goes through TextVisitFactory
 * (chat, signs, tooltips, text fields, ...), so shaping the string here covers
 * rendering and width measurement consistently.
 *
 * IMPORTANT: TextVisitFactory.visitFormatted has several overloads. A bare method
 * name ("visitFormatted") is ambiguous: in the real (intermediary-named) game the
 * refmap can only resolve one of them, and because require = 0 the other hooks
 * then fail silently, so the text is never shaped. Every target below therefore
 * carries its full descriptor. The shaper is idempotent (its output only contains
 * Private Use chars), so it is harmless if one overload calls another.
 */
@Mixin(TextVisitFactory.class)
public abstract class TextVisitFactoryMixin {
    @ModifyVariable(
            method = {
                    // core overload; all other visitFormatted(String, ...) overloads end up here
                    "visitFormatted(Ljava/lang/String;ILnet/minecraft/text/Style;Lnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    "visitFormatted(Ljava/lang/String;ILnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    "visitFormatted(Ljava/lang/String;Lnet/minecraft/text/Style;Lnet/minecraft/text/CharacterVisitor;)Z",
                    // used by text fields / plain strings without formatting codes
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

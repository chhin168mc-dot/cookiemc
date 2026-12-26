package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerSizeScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(TitleScreen.class)
public abstract class TitleScreenMixin extends Screen {
    protected TitleScreenMixin(Text title) {
        super(title);
    }

    @Inject(method = "init", at = @At("TAIL"), require = 0)
    private void khmerchat$addSizeButton(CallbackInfo ci) {
        this.addDrawableChild(ButtonWidget.builder(Text.literal("ទំហំអក្សរខ្មែរ"),
                        b -> this.client.setScreen(new KhmerSizeScreen(this)))
                .dimensions(4, 4, 110, 20).build());
    }
}

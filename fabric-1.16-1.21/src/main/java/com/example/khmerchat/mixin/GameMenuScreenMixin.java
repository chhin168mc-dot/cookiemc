package com.example.khmerchat.mixin;

import com.example.khmerchat.KhmerSizeScreen;
import net.minecraft.client.gui.screen.GameMenuScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(GameMenuScreen.class)
public abstract class GameMenuScreenMixin extends Screen {
    protected GameMenuScreenMixin(Text title) {
        super(title);
    }

    /** Puts the button directly under the lowest menu button (Disconnect). */
    @Inject(method = "init", at = @At("TAIL"), require = 0)
    private void khmerchat$addSizeButton(CallbackInfo ci) {
        ButtonWidget lowest = null;
        for (Object child : this.children()) {
            if (!(child instanceof ButtonWidget)) continue;
            ButtonWidget b = (ButtonWidget) child;
            if ((lowest == null || b.getY() + b.getHeight() > lowest.getY() + lowest.getHeight())) {
                lowest = b;
            }
        }

        int x = 4, y = 4, w = 110, h = 20;
        if (lowest != null) {
            x = lowest.getX();
            w = lowest.getWidth();
            y = Math.min(lowest.getY() + lowest.getHeight() + 4, this.height - h - 4);
        }

        this.addDrawableChild(ButtonWidget.builder(Text.literal("ទំហំអក្សរខ្មែរ"),
                        b -> this.client.setScreen(new KhmerSizeScreen(this)))
                .dimensions(x, y, w, h).build());
    }
}

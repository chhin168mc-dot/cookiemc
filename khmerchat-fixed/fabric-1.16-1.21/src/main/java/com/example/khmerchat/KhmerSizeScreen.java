package com.example.khmerchat;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.SliderWidget;
import net.minecraft.text.Text;

/** Screen opened from the title / pause menu to set the Khmer text size. */
public class KhmerSizeScreen extends Screen {
    private final Screen parent;
    private final float startScale;
    private SizeSlider slider;

    public KhmerSizeScreen(Screen parent) {
        super(Text.literal("ទំហំអក្សរខ្មែរ"));
        this.parent = parent;
        this.startScale = KhmerConfig.getScale();
    }

    @Override
    protected void init() {
        int w = 200;
        int x = this.width / 2 - w / 2;
        int y = this.height / 2 - 20;

        slider = new SizeSlider(x, y, w, 20, KhmerConfig.getScale());
        this.addDrawableChild(slider);

        this.addDrawableChild(ButtonWidget.builder(Text.literal("កំណត់ឡើងវិញ"), b -> {
            KhmerConfig.setScale(1.0f);
            this.clearAndInit();
        }).dimensions(x, y + 26, w, 20).build());

        this.addDrawableChild(ButtonWidget.builder(Text.literal("រួចរាល់"), b -> this.close())
                .dimensions(x, y + 52, w, 20).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        super.render(context, mouseX, mouseY, delta);
        context.drawCenteredTextWithShadow(this.textRenderer, this.title, this.width / 2, this.height / 2 - 50, 0xFFFFFF);
        context.drawCenteredTextWithShadow(this.textRenderer,
                Text.literal("ខ្ញុំស្រលាញ់ប្រទេសកម្ពុជា"), this.width / 2, this.height / 2 - 36, 0xAAAAAA);
        context.drawCenteredTextWithShadow(this.textRenderer,
                Text.literal("ការផ្លាស់ប្តូរនឹងអនុវត្តពេលចុច រួចរាល់"), this.width / 2, this.height / 2 + 82, 0x888888);
    }

    @Override
    public void close() {
        KhmerConfig.save();
        if (this.client != null) {
            this.client.setScreen(parent);
            // Fonts are built at resource load, so a reload is needed for a new size.
            if (Math.abs(KhmerConfig.getScale() - startScale) > 0.001f) {
                this.client.reloadResources();
            }
        }
    }

    private static final class SizeSlider extends SliderWidget {
        SizeSlider(int x, int y, int width, int height, float scale) {
            super(x, y, width, height, Text.empty(),
                    (scale - KhmerConfig.MIN) / (KhmerConfig.MAX - KhmerConfig.MIN));
            this.updateMessage();
        }

        @Override
        protected void updateMessage() {
            int pct = Math.round(KhmerConfig.getScale() * 100f);
            this.setMessage(Text.literal("ទំហំ: " + pct + "%"));
        }

        @Override
        protected void applyValue() {
            KhmerConfig.setScale(KhmerConfig.MIN + (float) this.value * (KhmerConfig.MAX - KhmerConfig.MIN));
        }
    }
}

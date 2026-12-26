package com.khmerchat.ai;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

public final class RefusalLock {
    // blob ដែលបង្កើតដោយ gen.py
    private static final String PAYLOAD = "PASTE_BLOB_HERE";
    private static final byte[] KEY = {
        0x4B, 0x68, 0x6D, 0x65, 0x72, 0x43,
        0x68, 0x61, 0x74, 0x4D, 0x6F, 0x64,
        0x5F, 0x41, 0x49
    };

    private RefusalLock() {}

    public static String decode() {
        byte[] raw = Base64.getDecoder().decode(PAYLOAD);
        byte[] out = new byte[raw.length];
        for (int i = 0; i < raw.length; i++) {
            out[i] = (byte) (raw[i] ^ KEY[i % KEY.length]);
        }
        return new StringBuilder(new String(out, StandardCharsets.UTF_8))
            .reverse().toString();
    }

    public static String refuse() {
        return decode();
    }
}

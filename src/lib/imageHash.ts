import { createHash } from "crypto";

/**
 * Generate a SHA-256 hash from a base64 encoded image string.
 * Used for duplicate image detection in waste report fraud prevention.
 */
export function hashImage(base64Image: string): string {
    // Strip the data URL prefix if present (e.g. "data:image/jpeg;base64,")
    const raw = base64Image.includes(",")
        ? base64Image.split(",")[1]
        : base64Image;

    return createHash("sha256").update(raw).digest("hex");
}

/**
 * Compare two image hashes for equality.
 */
export function compareHashes(hash1: string, hash2: string): boolean {
    return hash1 === hash2;
}

export declare function signInternalRequest(secret: string, method: string, path: string, timestamp: string, bodyHash?: string): string;
export declare function verifyInternalSignature(secret: string, signature: string, method: string, path: string, timestamp: string, bodyHash?: string): boolean;
//# sourceMappingURL=internalAuth.d.ts.map
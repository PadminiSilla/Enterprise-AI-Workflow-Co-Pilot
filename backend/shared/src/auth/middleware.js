"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
exports.requireRoles = requireRoles;
exports.requireInternal = requireInternal;
const crypto = __importStar(require("node:crypto"));
const internalAuth_1 = require("./internalAuth");
const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || 'http://auth-service:8101';
const INTERNAL_SECRET = process.env.INTERNAL_SERVICE_SECRET || '';
async function requireAuth(req, res, next) {
    const authorization = req.header('authorization');
    if (!authorization)
        return res.status(401).json({ error: 'Missing authorization' });
    try {
        const resp = await fetch(`${AUTH_SERVICE}/api/v1/auth/validate`, { method: 'POST', headers: { authorization, 'x-internal-service-secret': INTERNAL_SECRET }, body: JSON.stringify({}) });
        if (resp.status !== 200)
            return res.status(401).json({ error: 'Invalid token' });
        const payload = (await resp.json());
        req.user = payload.user;
        next();
    }
    catch (err) {
        res.status(502).json({ error: 'auth_service_unavailable' });
    }
}
function requireRoles(required = []) {
    return (req, res, next) => {
        if (!required || required.length === 0)
            return next();
        const user = req.user;
        if (!user || !user.roles)
            return res.status(403).json({ error: 'forbidden' });
        const ok = required.some((r) => user.roles.includes(r));
        if (!ok)
            return res.status(403).json({ error: 'forbidden' });
        next();
    };
}
function requireInternal(req, res, next) {
    const sig = req.header('x-internal-signature') || '';
    const ts = req.header('x-request-timestamp') || '';
    const id = req.header('x-request-id') || '';
    if (!sig || !ts || !id)
        return res.status(401).json({ error: 'missing_internal_auth' });
    // replay protection: timestamp within 2 minutes
    const now = Date.now();
    const then = Number(ts);
    if (isNaN(then) || Math.abs(now - then) > 2 * 60 * 1000)
        return res.status(401).json({ error: 'stale_request' });
    const bodyHash = req.body ? cryptoHash(JSON.stringify(req.body)) : '';
    const ok = (0, internalAuth_1.verifyInternalSignature)(INTERNAL_SECRET, sig, req.method, req.path, ts, bodyHash);
    if (!ok)
        return res.status(401).json({ error: 'invalid_signature' });
    next();
}
function cryptoHash(payload) {
    return crypto.createHash('sha256').update(payload).digest('hex');
}

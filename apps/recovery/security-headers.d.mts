export declare function rpcOrigins(env?: NodeJS.ProcessEnv): string[];
export declare function contentSecurityPolicy(o?: { dev?: boolean; meta?: boolean; env?: NodeJS.ProcessEnv }): string;
export declare function securityHeaders(o?: { dev?: boolean; env?: NodeJS.ProcessEnv }): Array<{ key: string; value: string }>;
export declare function headersFile(env?: NodeJS.ProcessEnv): string;

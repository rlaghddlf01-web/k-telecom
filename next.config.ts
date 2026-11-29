import type { NextConfig } from "next";

// 가입 방법이 셀프개통 하나뿐이라 "가입 방법"(/plans/apply)으로 합쳤다. 예전 셀프개통 주소는 끊기지 않게 임시 이동시킨다.
const LANGS = "ko|kr|en|ja|ru|vi|zh|th|uz|km|ne|my|si|mn|bn|kk|ur|tl|id";

// 프리티 가입 화면 중계 주소 (비어 있으면 꺼져 있다). 이 주소로 들어온 모든 요청은 중계 처리기로 보낸다.
const RELAY_HOST = process.env.NEXT_PUBLIC_FREET_RELAY_HOST;

const nextConfig: NextConfig = {
  async rewrites() {
    if (!RELAY_HOST) return [];
    return { beforeFiles: [{ source: "/:path*", has: [{ type: "host", value: RELAY_HOST.split(":")[0] }], destination: "/relay-freet/:path*" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    return [
      { source: "/plans/self", destination: "/plans/apply", permanent: false },
      { source: `/:lang(${LANGS})/plans/self`, destination: "/:lang/plans/apply", permanent: false },
    ];
  },
};

export default nextConfig;
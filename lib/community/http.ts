import { NextResponse } from 'next/server';
export const json = (value: unknown, status=200) => NextResponse.json(value,{status,headers:{'Cache-Control':'no-store'}});
export function unavailable() { return json({error:{code:'service_unavailable',message:'서비스 연결을 준비하고 있습니다.',retryable:true}},503); }
export function writesUnavailable() { return json({error:{code:'authentication_not_configured',message:'계정 인증 연결 후 공개 작성이 가능합니다.',retryable:false}},503); }

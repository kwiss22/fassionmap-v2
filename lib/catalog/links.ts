import type {Merchant} from './schema';
function webUrl(raw:string){const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)throw Error('invalid_url');return u;}
export function validateMerchant(merchant:Merchant){if(/(^|\.)(localhost|local|internal|test|example|invalid)$/.test(merchant.originalHost)||/^[\d.]+$/.test(merchant.originalHost))throw Error('invalid_merchant_host');}
export function validateLinks(original:string,affiliate:string|null,merchant:Merchant){
 validateMerchant(merchant);const source=webUrl(original);if(source.hostname!==merchant.originalHost)throw Error('merchant_mismatch');
 if(!affiliate)return {original:source.href,affiliate:null};
 if(!merchant.affiliateApproved||!merchant.deeplinkAllowed)throw Error('merchant_not_approved');
 const target=webUrl(affiliate);
 // Only the supplied, understood LinkPrice URL format is enabled initially.
 if(target.hostname!=='newtip.net'||target.pathname!=='/click.php'||target.searchParams.getAll('tu').length!==1||target.searchParams.getAll('m').length!==1||target.searchParams.get('m')!==merchant.networkCode||!target.searchParams.get('a'))throw Error('unsupported_affiliate_link');
 if([...target.searchParams.keys()].some(k=>!['m','a','l','l_cd1','l_cd2','tu'].includes(k))||!/^A[0-9]+$/.test(target.searchParams.get('a')!))throw Error('unsupported_affiliate_link');
 if(webUrl(target.searchParams.get('tu')!).href!==source.href)throw Error('affiliate_destination_mismatch');
 return {original:source.href,affiliate:target.href};
}

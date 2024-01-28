export default function parseJwt(jwt: string) {
  try {
    const [headers, payload, signature] = jwt.split('.');
    return {
      headers: JSON.parse(atob(headers)),
      payload: JSON.parse(atob(payload)),
      signature
    };
  } catch {
    return null;
  }
}

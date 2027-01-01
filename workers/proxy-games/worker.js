// TEMPLATE: filled by scripts/build-games-workers.mjs. Do not edit worker.js directly.
const PUBLIC_HOST = "proxy-games.humming6ird-9.workers.dev";
const PUBLIC_ORIGIN = "https://" + PUBLIC_HOST;
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);
const HOP_BY_HOP = ["connection", "keep-alive", "proxy-authenticate", "proxy-authorization", "te", "trailer", "transfer-encoding", "upgrade"];
const FRAME_ANCESTORS = "*";

const KRILLION = {
  key: "krillion",
  name: "Krillion",
  title: "Krillion",
  prefix: "",
  launchQuery: "",
  upstreamOrigin: "https://krillion.io",
  upstreamPath: "",
  upstreamHost: "krillion.io",
  rewriteOrigin: true,
  cover: "https://krillion.io/og.png"
};

const FIFTIETH_FLOOR = {
  key: "fiftieth-floor",
  name: "Fiftieth Floor",
  title: "The Last Elevator",
  prefix: "/fiftieth-floor",
  launchQuery: "?lang=en",
  upstreamOrigin: "https://tesaguridesu.com",
  upstreamPath: "/games/fiftieth-floor",
  upstreamHost: "tesaguridesu.com",
  rewriteOrigin: false,
  cover: "https://tesaguridesu.com/games/fiftieth-floor/media/fiftieth-floor-list-en-v1.jpg"
};

// Second part of the compressed game catalog. cdn-games stores the first part and
// reads this part from /__catalog-part, so the game list lives inside workers.
const CATALOG_B =
  "MlI8y/xL9Ekk0PVCsVRqFjmiHE8dJKEia1XjjfU87omwjueGKz8E4TJYdn/SWyMjPJefdIyHYmbkckl6vk/6E1iKtnzgxhxZ1LOhMNLBYmyhDQmh+3mhEfikc3Jk6OqNgnUPBpanc10M7Dz4RFs75rBg/x7UlYN2DVDoLM4SjSfwM/9dFg4in7lJCgO3z8LMYW1MK7Q/erXgM/ROZunpM1BljwB0oz+CQNDxWUKL/R+96O17didgZO+B07/m4L68+cEeSBIxbFNP1nukLowFFvuBmwLgtmymt6cTQDsDiZkme8PPhkN095lMaRrBZ7NTS9eev8p/C6452EAjl7kwnL2/hg0HxMIkIPuh1AyuebglIggEoqd3L4NrvoXRykR7o136Cupir7O+Ftwo3DL9BPSFz84o6w3xHkHq+yr+C4aTX6oF18LFPGEtug2LTEenGVe40qDfZRMZkd7iWnq6KVepPtWqz+PylgUpnYg9z97RJtPGi/IxTK1X7DZ34Al8fi3YNQxMDcQNIx5xkJRTBzsfskmpnW4VU2DFcw68B+OUGrr6Qpv1/49t1os2SYBS+BmNjf5dhA4vTX4wkKtWghFfyhBeY8J3Khjx+Hc8sEitwFXRwWlrfrKxN/AVJrJ7nL6rXsZD98V5MOI72o2RDxp1kuTY9XoVJ9/nPkOV2GyUmsf57pR1ZoMxu5HO6H3VNWTdcikLybL/ZC0SL8TMwp1dKNlh0jUxFEZ7Yn3EHwSbZkJEhm6zkeBurreUWnIyaMERs6dSt8Dml/BtrUIYaWpEohVJtMAfKWiYvO9dQRpilQTkAwNcDlPYM9F8CWe0hCnWSEYF4RTjkUKZTFYQp3uWuc3JceBVIKFI9gcKrnF8CcvE16GYXpmQ1dzu6j8PRlJFG77GDTKSSuwMHT6e1XzhHlKrnjUegVpJFnMUnDUfwdvCAez37FPo+RnurwP4SkVi/bjmmOz+90Kr5lERWcOykY523bUbIbw+RUle" +
  "VN3ByBvocuc+clSCgr33yEhCjIX7Rz485EZx1vcul8Xtj7XWsApTDkL14Wx0/ZFWCwZj3lbzRFaXMNEF6vnckVYrQeQK7SKtSP3U1vd/gulugQ3KQX2/NwTbtTEzPCRfs5F2mv1cH2FGiyQxI/tMvVQ/ZMhZ9jxItdPl+3patpnWq2054So6wgVtkZeDjGCpyUHKwVDTsz7VajAyZyBgReljMMpNRGTSKHcS5nWMs67e2aWPtmzGk5Vn9edbNpRZBkPo0dYJbiKj4Qd6Ux5oVaoHN/xBFpbVlo21cSSBPvHCBNK3tUqBFqZNBWLM5k27Bd8A8v1TJCbc7+XL4AYGCiDt6OaiSSVQfw/qcDOnbf8EPoLpQSEEqj0tJLWFv4n2OKHNBJsjDImXEm8CeiM2uzcHxw7Zl1SSN2Lj0cHKN/VC+xvYtCY6EnRx3Mjf5YpDthnr5Z/gGebxFUIfwkmTCZErngOY74CgoM7l8zmIrBvPAPV5SFby58HtYoFy8p4TXnKIQd4uFkaTC+PRxjuV8CmQghco0JLKfUXdvk3ZjU4LOvs21UaWqsGtIuN+V1gnFCb7TOw3Byrc8S2bSfJ8qj8BkPr9Vglyznl/3Ru0Or/8QOPNhHqNbrXrJfpj4DR/5NFTC25tLBn9M4YFGaRV2ubfYRZzV+jAmkjHmkx3sYfmOJcwYbtd35Zqwe3ayxFu17eszvaGm2ArAWqXmsGYk9Wb32ML8lKr7oHeiqP2OE8uV2MeAvB+CIM18wPVyTh5hayEkRyj3kFys/SgfSXvhgDY+R7kHeUfwboanvmPQFB5PxCosQMNtWNdvXzaxpirHcJjoHUcoPoeIj26yx1gGmqd+c+qe1huY/mo1oyHGhKTw8DvyLNtP3JhzqT21yHlLBsngltxKn/rkZGvFNBhLxNou/NRPNFuyyPb+WJZj3/Cs8x7liNFLApsRUnul5utt87bQejJbQTjXuszoIKvyPviF00unGOxXHp36rHQ" +
  "cCU/ItHqwVi4wtoZYoFxrIWS9+zOECH2xLO78e1yVt67hC9IeUXqnz/6ZGYkTwppjJFzWETRgcEWIguSVqZDnmwzC2GnB00T8jqDtw/tH2iQ2Pvq5eUlnQu5ym+gxL8IxvJewC9R7b22TudlCCe5J6oj5y1aNjLrIs9XGvkhiz2eu0guYWORAe6MVuV6pVJBLxO+zAVJrfBZQqaI0Kr7x7R0GaD1cgiHoTKHzM26snU6XC2kjcvVSlkTs1BeaFOGDQsmChYpn+ypzzrQgMj325IOAC4Jh6c8jFlLbZ03ZakFY70Sqedri6QPTYEBHuf9bVZAOmZrHU+OPypArJMIbo6q9lJheBI9h0CPb2n3FnCYGhrSme4gA+7vr10WijQvJ6szsnv1GtNdOanFB7jkj4BwapAqT4/GMzbSpkdjZxMeyZAnbOIVXnuwiNhXYfAS+F787/9O4Nu7XtGCB8w0RFeQim0zrxV8pYjemB32L8obWB/6BWsYcdwvAng5I0Bb7ywNFMmWSFxWAX9zdu7bPACbZ3Xfw2TrCNQAjgzkLdYhC2FbeYgVQ0RfW2//A94PpH0jtJ60I8mASivvpCvmVApxx/YoIM1Y5wTHuRmSQUUzGBvtxMrbSo7Xv9agSI9EYZBdGGFVzhrEov0lhzDg6uqKtYxQeMomZ72z8dnt6We/QITDACK96LR3nJrwBT3l+EWkEujb9mk/9xO+jECz+4gY9nT3ogIh+QoTSt8z38pQulPfvgP+oXQet1RzvWG38/n21IevwPW2VgE2j90HoOhgq5FJAM3rWqgFeUtdBhPwnUkivA0C9DisnxTaloM17USEWialRpHACSki1aAs8rv/Yp8kxeU+A7HNPkPGnIcc+6oT4iaegPw3lnxziC5/mi8+ckZTsKVS8yizNxOltuKti1PcQGtBd+lEhnu3qctgIiNoNfyTh14f5/04HkHAlT6GNJ5iYR8xUR5CvtoLIjeeQArcy/bo532i2NRS" +
  "s4m4p86DpUCoo9xAbDu5bY0q1VoFFpq+eK4h31hzuglP1P8QNoqV4fHRBvKCEpjyQhPZ3AGuBV5YzMVxntW6VAXJKURVMCoAMeRt4G8zsRPVou9QanzVxgmo0iZaL5zOCgd262s8ApHR+4RCMGgDw4Ydp0ECO//BFlEGcM9ZNhKRFPAqn5Gf6iRfLJI/gYX0eGhqckW6zlNvHKJ6qjuMtVPFLx5fbYcP+9WeZWfJmTyDj8SUyxjCjqnzz/X7f/z9X//x9//8j7//j3/8/b/+3//2X37AEZlyrE2fU1ytKU/Z92zE73H/FT6SnB7yQhEKNXO1RjmbSZGceo3tEWEMFhkHC4ITCa89ImBFE6Q6P1GutsNDOEOeZk57h84BDPVpjkIKRRXzDTcpZ5+ltivv+HFzO2pd/1I6D/ytAVeOSa5gvVO6DKadMckDuVQk3YHCl5yKpqHhGfNyX6jVkXdh7GldNGckzGcUzx0dIjiLkqio3j317QIqkK483Uv1pmAXE1KqG7DmzrJrTqbtFjpCCrVCwmf4KOzE0RhFLDP9J0Q22eGhvsDkyXuRE+Fz6mgLdKSIBcKiDagOyOEWzjPRlOfhyVvzgInagFC9t1iI0J2sWACut7VKgc1jT7CfyNuzEZBhKjR24ImmiVBeeUeprcvnJNEkg47HIDy+TyA0JYjIBhszsKrnyKbgt8l58BDzKmJfK6zGqqW6r+EflmkiXUwiB0IEl+1L/0sv5TTRG8jCIDqmUAmk84Fp6FTpjR8E7XHKe18DH+PIh27chda5CKY6gbok9U513vC1BlVZmivptiTI8UeXiuqMsys2AeIiD41nIjx14WEdsEZF0tPu9lAI34qRhmjA570eAQfDZ8WSp+RnUsSrgy0MBVvy1ICHkoeuiJYi1ktWZy21FAm7sglZPx+CkBXVd/TBwZ3j/e3kanB107r29zviNwBlR+fQAJx4CWrj9l6/hJE2GliouebkbhR4rX8/B5tI7pYe" +
  "cMfXAqI8ys252ceMqHvQ4ikpSl9CGl2EGANmkeRqtd3NfGG5P82wIyKvDT+RSTngooHBnyXxivbLYJpptRQIH+Wjcnm3x2usy1BD0vlyhWnhPudLMRoa9qvV91CvJn2l1l9zGcFFhvzcHh4SstoOfSTAwyd3wghUNcbbE08zA2NlLIMrAiVSorB+vUTORGLDvvIkEeSVAOqBjlc92BES1QYsaXa5KXe5UQQAS9FibcOlMhrqJnKAYtOEQurs83fc7OzPqQMEg6nqFZEtu1gc5HiZqz8hzugO5T7EEdDSAu/aamtEOasfAGQFd9wbCm+Qh4UF0gGckzvlPu+dbgrebz88Ci2ikwWd8h1gqPWKVqLIf/Yq/FrXTzucrAYG0WBGcLJeHh8NYDFCuL05c52VWd1ERbgSQpDPyTo4NwtBgbgeA1ibrOm14s8rs7aQvxdOVs9KTCKhCHsKz4XSlrWk8er0J8VDvuaKv1SA2AR+Rh8XXIWCNH7NpwXXGgFZX+j0SNwjgtGzJgpLwef1teIhZIpP4NBh3ZpEcGVfmIAp1thwFUob6ufdnjo2FjBBmedm+XzSvdJyF5Dk+TT+mhsZxjSGJRGTsLxjvftYzkmrU3gckHSUfPt2ngAejrcH38oVJ2Mh6t9BG9es+2k4gjSoD8eAYwlT41FZaxfusYgn/EzR13wGYnW8d8+rnh2/ZJePikdeDHoM8oqd5nMYq1YqFAWYZPY9JVIp7NHX3jwCIsT8/gjsNeIkgqh+XzsUeGKD+j0RxUN9VEBGWEe1YWLW8fZkBIm1oxXPhEm5AavsXV6neWZEKuiqQJxe1CnCoFFkvVPf5EMINKCja41AAiZdX6XXZl4WQG0KUglKIv+yNYPpRptogS303Xd0SJH3egW8XtAx+Gk6gus8+TNuZsJ4CD0HrBiB+1//k72fMQS+in4oNQJvND/jFJuM7IZKF5T1YXIRxRb2++j8jKt8JeHCZEUBsG5LyjTonbhx9K7N" +
  "iG50nORNM4SmhWurgUyUxjoTQrGZdFxZNrj9zgd8pFAqoES/UUpBJGYiESvYiMiTDWGPUGFmjrLMh/ylMR5BsSdPZLaO0HljpactU0yV0yUij9shpL4lkN3MC0nqAYJJcq9YRRIxy6QXUjWCmQBTzt4P2q0f/ET4/E1vSvTvLOYOzqWOjbbsRshlPNfGFwj2KKQq5yHw7UVYFH7FE+YAkmOZlXCt+ksuH0oe+klT0D7ENvbE0MGkqGjjM48Njx3fepoNw0GAHLEUiuR9v4okghXo79pw8gq0q92nTyvdhtxIRVEIyfi6qIYDceVlEXdSRRScEBmo+ylmxbnPGoFoQTODLV8Mim5RaKVB9VlXPBpFGJnXKhTeJHgkNkVxXBSTn9aLwCqLN0v8X8X6voKZ1UqVP2ic1d74oDRFKJrdzlvG2W7HzaWJzszibBl9iDfL2odnfjCv9rz2GrjoO9rO/n2NfmuUdX9vfnOY9T/qa/01cNHX+rd60NjHCnq9yh91oPEauOhAw3dgC00SGGkQlBfBDCrPMv3rVUwk2qIgXFc+bPatSrbsWpAH5KHEPSoh25VZDIUYXMcEmabPYODKQzbTpL+Drauj8ENIp2LvOodjc5Qns4dT7zGZCvLxIYw7oeyjVmCo+BjAphvufG/Ulk5qoQ2eIXDcLpYo3QcE0xFMfLwOx/MhAFvrYuFy48jAZqYdCXRbYZgjFMPOqe0Q/vf9rNWe/oA7QeexzlmV+UR5IiR0Lr4xKqrtivp5nnKjVzlm2ZfVd2W/5Kn4Xa7y/OjDxq5wIJTVq63OaZi+8OOu8DOXKxlRDKui6DpPpdK53bExQAhNJsVkJXvFYKYLMRa94YbDNqsw+mse8lThPJgZISg4gYDLDb42Eg8LBbr8U2IUeoQkOHRhvBeWzoxcIywsdHHUD53Owc91Yp5mxco5omgQztDb7oN+nuXL4m81eN9NH2nyNJHjLF/u/kLDHVkdA3NhRU59hQ124g1h" +
  "0CEz1weRy2wj8Ic2IMAhidtsQ6qtBZkPYRQbBNmJfCzF0wNeFuhAyupM7KdzHwtmRHrxHaeMMG3k47GSPrAXZUjBXq0GX1IIw2GveM3TFK7uh2gM54f0o2g7jZfhbBzDeANH+FvltxT07lDjF3irb9DYTbc3uRv2etdTnJJckXJTLqSIytUqtIpfII8Ez7X0yn5h2GBJck/q67PCiYCZ+omcA+HFtgBmb0S1pduLsNPEv9Cyj8ZLUSeaL1V4JLSrvFiDJD6bQuKDdXHSQVg80Nr6aEb05Tpfb4T/71ZthRNqLTZr8WW5EWk+34j01lqOY/OVk4sa27E4oNC/evOFrwJs3Fdx763bkMAy0i/7edSaFplG8fux+G2W6vR7XuQvit9ODMmYWsJ2jQCwa77YpYhc/Srn5Ymce7Pbr7itt4c/pvDVsr94Rr0ZfJ0izo2Becnk9stNlziHDV8Usavv6I8JIXo7HTVcChOxJAOvE4+ZvwcKZFhn4CZilbQ2tG53YLPvEBeEzJVE9F3pMqDgY0Bpvys1gzvB2pD0C3YXIzAVsmTeWa0Gd4JnZJAEKw6waydftR4jLi7g9C5C1Hff0jTEwT7xROzbIGxH2L9kS4MgQT6aci24E3MSmQp/TSK7f8ArAXn2QovvE2RxVCTrh3L6swVFEn+zoEg2Cb9Pnx9wXFA7MYQ+v+jcIPJsRE0UPIzX1FaDO/i6eSsslOoEsafJ1ZGMIO60ibxFo5egtPX9n7A0QOW9AGjOtLHu6V9VwaCgJ8DdkNO13C5ig/zCcWMe170IftGxjnXhEf2LTmVMQKISRhrao9J5QPNAROEIzl9Xlg2/TGfXPfomJ6nYaiVP5b+B6W2tQrg+vPnb/wORnIkyN2wAAA==";

const GAMES = [KRILLION, FIFTIETH_FLOOR];

function coverPathFor(game) {
  return (game.prefix || "") + "/cover.png";
}

function publicGames() {
  return GAMES.map(game => ({
    game: game.name,
    key: game.key,
    name: game.name,
    title: game.title || game.name,
    folder: game.name,
    prefix: game.prefix || "/",
    launchQuery: game.launchQuery || "",
    cover: coverPathFor(game),
    upstream: game.upstreamOrigin + game.upstreamPath
  }));
}

async function coverResponse(game, method) {
  try {
    const upstream = await fetch(game.cover, {
      headers: { Accept: "image/*" },
      cf: { cacheEverything: true, cacheTtl: 86400 }
    });
    if (!upstream.ok) throw new Error("HTTP " + upstream.status);
    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "image/png");
    headers.set("Cache-Control", "public, max-age=86400");
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(method === "HEAD" ? null : upstream.body, { status: 200, headers });
  } catch (error) {
    return new Response("Cover unavailable. " + (error?.message || "Unknown error."), {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }
}

function isTextResponse(type) {
  return /^(?:text\/|application\/(?:javascript|x-javascript|json|manifest\+json|xml)|image\/svg\+xml)/i.test(type || "");
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rewriteOriginReferences(value, game) {
  const host = escapeRegExp(game.upstreamHost);
  return String(value)
    .replace(new RegExp("https?:\\/\\/(?:www\\.)?" + host + "(?=[/:?#\"'\\s]|$)", "gi"), PUBLIC_ORIGIN)
    .replace(new RegExp("(^|[\\s\"'(=])\\/\\/(?:www\\.)?" + host + "(?=[/:?#\"'\\s]|$)", "gi"), "$1//" + PUBLIC_HOST);
}

function rewriteCookieDomain(cookie, host) {
  return cookie.replace(new RegExp(";\\s*domain=\\.?" + escapeRegExp(host) + "(?=;|$)", "ig"), "");
}

function rewriteFiftiethHtml(value) {
  return String(value)
    .replace(/href="\/pages\//g, 'href="' + FIFTIETH_FLOOR.upstreamOrigin + '/pages/')
    .replace(/(<a\b[^>]*\bid="back"[^>]*\bhref=")\/(?=")/g, "$1" + FIFTIETH_FLOOR.upstreamOrigin + "/");
}

function rewriteFiftiethScript(value) {
  return String(value).replace(
    "$('back').href='/?lang='+lang;",
    "$('back').href='" + FIFTIETH_FLOOR.upstreamOrigin + "/?lang='+lang;$('back').target='_blank';$('back').rel='noopener';"
  );
}

function resolveGame(pathname) {
  return pathname === FIFTIETH_FLOOR.prefix || pathname.startsWith(FIFTIETH_FLOOR.prefix + "/")
    ? FIFTIETH_FLOOR
    : KRILLION;
}

function buildUpstreamUrl(incoming, game) {
  const upstream = new URL(game.upstreamOrigin);
  if (!game.prefix) {
    upstream.pathname = incoming.pathname;
    upstream.search = incoming.search;
    return upstream;
  }
  const rest = incoming.pathname.slice(game.prefix.length) || "/";
  upstream.pathname = game.upstreamPath + (rest.startsWith("/") ? rest : "/" + rest);
  if (rest === "/" && !incoming.searchParams.has("lang")) {
    const params = new URLSearchParams(incoming.search);
    params.set("lang", "en");
    upstream.search = params.toString();
  } else {
    upstream.search = incoming.search;
  }
  return upstream;
}

function upstreamReferer(referer, game) {
  try {
    const parsed = new URL(referer);
    if (parsed.origin !== PUBLIC_ORIGIN) return referer;
    if (game.prefix) {
      if (parsed.pathname === game.prefix || parsed.pathname.startsWith(game.prefix + "/")) {
        const rest = parsed.pathname.slice(game.prefix.length) || "/";
        return game.upstreamOrigin + game.upstreamPath + (rest.startsWith("/") ? rest : "/" + rest) + parsed.search;
      }
      return game.upstreamOrigin + parsed.pathname + parsed.search;
    }
    return game.upstreamOrigin + parsed.pathname + parsed.search;
  } catch (_) {
    return referer;
  }
}

function rewriteRedirect(location, upstreamUrl, game) {
  if (!location) return location;
  try {
    const target = new URL(location, upstreamUrl);
    if (target.origin !== game.upstreamOrigin) return location;
    if (game.prefix) {
      if (target.pathname === game.upstreamPath || target.pathname.startsWith(game.upstreamPath + "/")) {
        const rest = target.pathname.slice(game.upstreamPath.length) || "/";
        return PUBLIC_ORIGIN + game.prefix + (rest.startsWith("/") ? rest : "/" + rest) + target.search + target.hash;
      }
      return target.href;
    }
    return PUBLIC_ORIGIN + target.pathname + target.search + target.hash;
  } catch (_) {
    return location;
  }
}

const CLEAN_MIME = {
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  json: "application/json; charset=utf-8",
  wasm: "application/wasm",
  swf: "application/x-shockwave-flash"
};

const CLEAN_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type, Range, If-Range, If-None-Match",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, ETag, Last-Modified",
  "Cross-Origin-Resource-Policy": "cross-origin"
};

function cleanTextResponse(message, status) {
  return new Response(message, {
    status,
    headers: { ...CLEAN_CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function pathExtension(value) {
  const match = /\.([a-z0-9]+)$/i.exec(String(value || ""));
  return match ? match[1].toLowerCase() : "";
}

// Only links owned by genizy or gn-math are moved off jsDelivr/githack.
const PROXY_GITHUB_USERS = new Set(["genizy", "gn-math"]);
const USER_FILE_URL_RE = /(?:https?:)?\/\/((?:cdn|fastly|gcore|testingcf)\.jsdelivr\.net|(?:rawcdn|raw|bbcdn)\.githack\.com|cdn\.githack\.com)\/((?:[^\s"'<>()]|'(?=[A-Za-z0-9%]))+)/gi;

// Some gn-math loaders hide a hostname allow-list check (XOR key 183, hex array).
// Re-encode that token for this worker host so proxied loaders accept proxy-games.
const HOST_LOCK_TOKEN = "d0d99adad6c3df99d0dec3dfc2d599ded8";
const HOST_LOCK_REPLACEMENT = Array.from(new TextEncoder().encode(PUBLIC_HOST), byte => (byte ^ 183).toString(16).padStart(2, "0")).join("");

function rewriteBlockedUserUrls(value) {
  const text = String(value).replace(USER_FILE_URL_RE, (match, host, rest) => {
    const lower = host.toLowerCase();
    if (lower.indexOf("jsdelivr.net") >= 0) {
      if (rest.indexOf("gh/") !== 0) return match;
      const parts = rest.slice(3).split("/");
      const owner = parts.shift() || "";
      if (!PROXY_GITHUB_USERS.has(owner.toLowerCase())) return match;
      const repoTail = parts.shift() || "";
      const at = repoTail.indexOf("@");
      const repo = at >= 0 ? repoTail.slice(0, at) : repoTail;
      if (!repo) return match;
      let ref = at >= 0 ? repoTail.slice(at + 1) : "main";
      if (ref === "tree" || ref === "blob") ref = parts.shift() || "main";
      return PUBLIC_ORIGIN + "/gh/" + owner + "/" + repo + "/" + ref + (parts.length ? "/" + parts.join("/") : "");
    }
    const owner = rest.split("/")[0] || "";
    if (!PROXY_GITHUB_USERS.has(owner.toLowerCase())) return match;
    return PUBLIC_ORIGIN + "/gh/" + rest;
  });
  return text.split(HOST_LOCK_TOKEN).join(HOST_LOCK_REPLACEMENT);
}

function rewritePlayHtml(html, part, folderSeg) {
  const folderPath = "/play/pt" + part + "/" + folderSeg + "/";
  const cdnBase = "https://cdn-pt" + part + ".humming6ird-9.workers.dev/" + folderSeg + "/";
  let out = rewriteBlockedUserUrls(html);
  const sw = /serviceWorker|sw\.js/i.test(out);
  const localBase = sw ? folderPath : cdnBase;
  let baseHref = "";
  let hasBase = false;
  out = out.replace(/<base\b[^>]*>/i, tag => {
    hasBase = true;
    return tag.replace(/(\bhref\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i, (m, pre, d, s, u) => {
      const href = d ?? s ?? u ?? "";
      let next = /^\/gh\//.test(href) || /^https?:\/\//i.test(href) ? href : localBase;
      baseHref = next;
      return pre + '"' + next + '"';
    });
  });
  if (!hasBase) {
    baseHref = localBase;
    const tag = '<base href="' + localBase + '">';
    out = /<head\b[^>]*>/i.test(out) ? out.replace(/<head\b[^>]*>/i, m => m + tag) : tag + out;
  }
  out = out.replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, "");
  if (baseHref === localBase) {
    out = out.replace(
      /(<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (m, pre, d, s, u) => {
        const value = (d ?? s ?? u ?? "").trim();
        if (!value) return m;
        if (/^https:\/\/cdn-pt(?:1[0-2]|[1-9])\.humming6ird-9\.workers\.dev\//i.test(value)) {
          try {
            const parsed = new URL(value);
            const marker = "/" + folderSeg + "/";
            if (parsed.pathname.startsWith(marker) && /\.(?:m?js|css)$/i.test(parsed.pathname)) {
              return pre + '"' + PUBLIC_ORIGIN + folderPath + parsed.pathname.slice(marker.length) + parsed.search + parsed.hash + '"';
            }
          } catch (_) {}
          return m;
        }
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|\/|#)/i.test(value)) return m;
        if (!/\.(?:m?js|css)$/i.test(value.split(/[?#]/)[0])) return m;
        try {
          const target = new URL(value, "https://local.invalid" + folderPath);
          return pre + '"' + PUBLIC_ORIGIN + target.pathname + target.search + target.hash + '"';
        } catch (_) {
          return m;
        }
      }
    );
  }
  if (/\.swf\b/i.test(out)) {
    out = out.replace(/<object\b(?![^>]*\btype\s*=)([^>]*)>/gi, '<object type="application/x-shockwave-flash"$1>');
    out = out.replace(/<embed\b(?![^>]*\btype\s*=)(?=[^>]*\bsrc\s*=\s*(?:"[^"]*\.swf[^"]*"|'[^']*\.swf[^']*'))([^>]*)>/gi, '<embed type="application/x-shockwave-flash"$1>');
  }
  return out;
}

function upstreamRequestHeaders(request) {
  const headers = new Headers();
  for (const name of ["range", "if-range", "if-none-match", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Accept-Encoding", "identity");
  return headers;
}

function fetchUpstream(url, request) {
  return fetch(url, {
    method: request.method === "HEAD" ? "HEAD" : "GET",
    headers: upstreamRequestHeaders(request),
    redirect: "follow"
  });
}

function copyUpstreamHeaders(upstream, forcedType) {
  const headers = new Headers(CLEAN_CORS);
  for (const name of ["accept-ranges", "etag", "last-modified", "cache-control", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Content-Type", forcedType || upstream.headers.get("content-type") || "application/octet-stream");
  if (!upstream.headers.get("content-encoding")) {
    for (const name of ["content-length", "content-range"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
  }
  return headers;
}

function stripLengthHeaders(headers) {
  headers.delete("Content-Length");
  headers.delete("Content-Range");
  headers.delete("Content-Encoding");
}

function upstreamFailure(status, label) {
  return cleanTextResponse(label + " returned HTTP " + status + ".", status === 404 ? 404 : 502);
}

async function serveMissingFromBase(request, part, folderSeg, rest, incoming) {
  if (!rest || rest === "/") return null;
  try {
    const page = await fetch("https://cdn-pt" + part + ".humming6ird-9.workers.dev/" + folderSeg + "/", {
      headers: { Accept: "text/html" },
      redirect: "follow"
    });
    if (!page.ok) return null;
    const html = await page.text();
    const match = /<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(html);
    if (!match) return null;
    const base = rewriteBlockedUserUrls(match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (!base.startsWith(PUBLIC_ORIGIN + "/gh/")) return null;
    const target = new URL(rest.replace(/^\/+/, ""), base);
    if (target.origin !== PUBLIC_ORIGIN || !target.pathname.startsWith("/gh/")) return null;
    const synthetic = new URL(PUBLIC_ORIGIN + target.pathname + incoming.search);
    return await serveRaw(request, synthetic);
  } catch (_) {
    return null;
  }
}

async function servePlay(request, incoming) {
  const match = /^\/play\/pt(1[0-2]|[1-9])\/([^\/]+)(\/.*)?$/i.exec(incoming.pathname);
  if (!match) return cleanTextResponse("Use /play/pt1/... through /play/pt12/... to load a game.", 404);
  const part = Number(match[1]);
  const folderSeg = match[2];
  const rest = match[3] || "/";
  let upstream;
  try {
    upstream = await fetchUpstream("https://cdn-pt" + part + ".humming6ird-9.workers.dev/" + folderSeg + rest + incoming.search, request);
  } catch (_) {
    return cleanTextResponse("The CDN part could not be reached.", 502);
  }
  if (!upstream.ok && upstream.status !== 304 && upstream.status !== 206) {
    if (upstream.status === 404 && rest !== "/") {
      const fallback = await serveMissingFromBase(request, part, folderSeg, rest, incoming);
      if (fallback) return fallback;
    }
    return upstreamFailure(upstream.status, "The CDN part");
  }
  const upstreamType = upstream.headers.get("content-type") || "";
  const ext = pathExtension(rest.split("/").filter(Boolean).pop() || "");
  const isHtml = rest === "/" || /^text\/html/i.test(upstreamType) || ext === "html" || ext === "htm";
  const isText = isHtml || ext === "js" || ext === "mjs" || ext === "css" || /^(?:text\/css|text\/javascript|application\/(?:javascript|x-javascript))/i.test(upstreamType);
  const forcedType = isHtml ? "text/html; charset=utf-8"
    : ext === "css" || /^text\/css/i.test(upstreamType) ? "text/css; charset=utf-8"
    : isText ? "text/javascript; charset=utf-8"
    : upstreamType || CLEAN_MIME[ext] || "application/octet-stream";
  const headers = copyUpstreamHeaders(upstream, forcedType);
  if (request.method === "HEAD") return new Response(null, { status: upstream.status, statusText: upstream.statusText, headers });
  const length = Number(upstream.headers.get("content-length") || 0);
  if (upstream.status === 200 && isText && !request.headers.has("range") && length < 4_000_000) {
    let text = await upstream.text();
    text = isHtml ? rewritePlayHtml(text, part, folderSeg) : rewriteBlockedUserUrls(text);
    stripLengthHeaders(headers);
    headers.set("Cache-Control", "no-cache");
    return new Response(text, { status: 200, headers });
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}

async function finishRawResponse(request, upstream, filePath) {
  const upstreamType = upstream.headers.get("content-type") || "";
  const ext = pathExtension(filePath);
  let forcedType = CLEAN_MIME[ext] || upstreamType || "application/octet-stream";
  if (upstreamType && !CLEAN_MIME[ext] && !/^text\/plain/i.test(upstreamType)) forcedType = upstreamType;
  const headers = copyUpstreamHeaders(upstream, forcedType);
  if (request.method === "HEAD") return new Response(null, { status: upstream.status, statusText: upstream.statusText, headers });
  const isText = ext === "js" || ext === "mjs" || ext === "css" || ext === "html" || ext === "htm" ||
    /^(?:text\/(?:html|css|javascript)|application\/(?:javascript|x-javascript))/i.test(upstreamType);
  const length = Number(upstream.headers.get("content-length") || 0);
  if (upstream.status === 200 && isText && !request.headers.has("range") && length < 4_000_000) {
    const text = rewriteBlockedUserUrls(await upstream.text());
    stripLengthHeaders(headers);
    headers.set("Content-Type", ext === "css" || /^text\/css/i.test(upstreamType) ? "text/css; charset=utf-8"
      : ext === "html" || ext === "htm" || /^text\/html/i.test(upstreamType) ? "text/html; charset=utf-8"
      : "text/javascript; charset=utf-8");
    return new Response(text, { status: 200, headers });
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers });
}

async function serveRaw(request, incoming) {
  const segs = incoming.pathname.slice(4).split("/");
  if (segs.length < 3 || !segs[0] || !segs[1] || !segs[2]) return cleanTextResponse("Use /gh/owner/repo/ref/path to load a file.", 400);
  const owner = segs[0], repo = segs[1], ref = segs[2];
  let tail = segs.slice(3).join("/");
  if (!tail || tail.endsWith("/")) tail += "index.html";
  const rawUrl = refName => "https://raw.githubusercontent.com/" + owner + "/" + repo + "/" + refName + "/" + tail + incoming.search;
  let upstream;
  try {
    upstream = await fetchUpstream(rawUrl(ref), request);
    if (upstream.status === 404 && ref === "main") {
      const retry = await fetchUpstream(rawUrl("master"), request);
      if (retry.status !== 404) upstream = retry;
    }
  } catch (_) {
    return cleanTextResponse("The file host could not be reached.", 502);
  }
  if (!upstream.ok && upstream.status !== 304 && upstream.status !== 206) return upstreamFailure(upstream.status, "The file host");
  return finishRawResponse(request, upstream, tail);
}

async function serveCleanRoute(request, incoming) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CLEAN_CORS });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD, OPTIONS", ...CLEAN_CORS } });
  }
  if (incoming.pathname.startsWith("/play/")) return servePlay(request, incoming);
  if (incoming.pathname.startsWith("/gh/")) return serveRaw(request, incoming);
  return cleanTextResponse("Not found.", 404);
}


export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.pathname === "/__catalog-part") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD" } });
      }
      return new Response(request.method === "HEAD" ? null : CATALOG_B, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, max-age=86400"
        }
      });
    }
    if (incoming.pathname.startsWith("/play/") || incoming.pathname.startsWith("/gh/")) {
      return serveCleanRoute(request, incoming);
    }
    if (incoming.pathname === "/__health" || incoming.pathname === "/__games") {
      return Response.json({
        ok: true,
        worker: "proxy-games",
        game: KRILLION.name,
        upstream: KRILLION.upstreamOrigin,
        games: publicGames()
      }, {
        headers: { "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" }
      });
    }
    const coverGame = GAMES.find(game => incoming.pathname === coverPathFor(game));
    if (coverGame && (request.method === "GET" || request.method === "HEAD")) {
      return coverResponse(coverGame, request.method);
    }
    if (incoming.pathname === FIFTIETH_FLOOR.prefix) {
      const target = new URL(incoming.href);
      target.pathname = FIFTIETH_FLOOR.prefix + "/";
      return Response.redirect(target.href, 308);
    }
    if (!ALLOWED_METHODS.has(request.method)) {
      return new Response("Method not allowed.", { status: 405, headers: { Allow: "GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS" } });
    }

    const game = resolveGame(incoming.pathname);
    const upstreamUrl = buildUpstreamUrl(incoming, game);
    const requestHeaders = new Headers(request.headers);
    for (const name of HOP_BY_HOP) requestHeaders.delete(name);
    for (const name of ["host", "content-length", "accept-encoding"]) requestHeaders.delete(name);

    if (requestHeaders.get("Origin") === PUBLIC_ORIGIN) requestHeaders.set("Origin", game.upstreamOrigin);
    const referer = requestHeaders.get("Referer");
    if (referer) requestHeaders.set("Referer", upstreamReferer(referer, game));

    const init = { method: request.method, headers: requestHeaders, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

    try {
      const upstreamResponse = await fetch(new Request(upstreamUrl.toString(), init));
      const headers = new Headers(upstreamResponse.headers);
      for (const name of HOP_BY_HOP) headers.delete(name);

      for (const name of ["content-security-policy", "content-security-policy-report-only"]) {
        const value = headers.get(name);
        if (value) {
          let policy = game.rewriteOrigin ? rewriteOriginReferences(value, game) : value;
          if (/frame-ancestors\s+[^;]+/i.test(policy)) {
            policy = policy.replace(/frame-ancestors\s+[^;]+/ig, "frame-ancestors " + FRAME_ANCESTORS);
          } else {
            policy += "; frame-ancestors " + FRAME_ANCESTORS;
          }
          headers.set(name, policy);
        }
      }
      headers.delete("X-Frame-Options");
      const location = headers.get("Location");
      if (location) headers.set("Location", rewriteRedirect(location, upstreamUrl, game));

      if (headers.get("Access-Control-Allow-Origin") === game.upstreamOrigin) {
        headers.set("Access-Control-Allow-Origin", PUBLIC_ORIGIN);
      }

      const cookies = typeof upstreamResponse.headers.getSetCookie === "function"
        ? upstreamResponse.headers.getSetCookie() : [];
      if (cookies.length) {
        headers.delete("Set-Cookie");
        for (const cookie of cookies) headers.append("Set-Cookie", rewriteCookieDomain(cookie, game.upstreamHost));
      } else {
        const cookie = headers.get("Set-Cookie");
        if (cookie) headers.set("Set-Cookie", rewriteCookieDomain(cookie, game.upstreamHost));
      }

      let body = upstreamResponse.body;
      const contentType = headers.get("Content-Type") || "";
      if (body && isTextResponse(contentType)) {
        let text = await upstreamResponse.text();
        if (game.key === "krillion") text = rewriteOriginReferences(text, game);
        else if (/^text\/html/i.test(contentType)) text = rewriteFiftiethHtml(text);
        else if (/javascript/i.test(contentType)) text = rewriteFiftiethScript(text);
        body = text;
        for (const name of ["Content-Length", "Content-Encoding", "Content-MD5", "ETag"]) headers.delete(name);
      }

      return new Response(body, { status: upstreamResponse.status, statusText: upstreamResponse.statusText, headers });
    } catch (error) {
      return new Response(game.name + " proxy upstream request failed. " + (error?.message || "Unknown upstream error."), {
        status: 502, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
      });
    }
  }
};

/**
 * 极速箱 jisuxiang 工具逻辑适配层（vanilla mount）
 * 算法/流程摘自：参考源码/各类工具站参考/jisuxiang-master/src/app/tools/*
 * 仅复用产品逻辑，不复用其 React UI / 紫系皮肤
 */
import { btn, el, setMsg, shell, ta } from "./ui";

/** 可选依赖：构建期勿强制解析，缺包时运行时提示安装 */
function dynImport(name: string) {
  return import(/* @vite-ignore */ name);
}

export type AdapterId =
  | "json_formatter"
  | "url_encoder"
  | "timestamp_converter"
  | "encoding_converter"
  | "unicode_converter"
  | "crypto_tools"
  | "jwt_decoder"
  | "regex_tester"
  | "text_counter"
  | "text_space_stripper"
  | "password_generator"
  | "number_base_converter"
  | "subnet_calculator"
  | "cron_generator"
  | "date_calculator"
  | "timezone_converter"
  | "color_tools"
  | "css_gradient_generator"
  | "html_markdown_converter"
  | "yml_properties_converter"
  | "json_converter"
  | "code_formatter"
  | "image_compressor"
  | "image_watermark"
  | "base64_to_image"
  | "qrcode_generator"
  | "pdf_manager"
  | "pdf_compressor"
  | "generic_ref";

const SOURCE = "jisuxiang-master/src/app/tools";

/** 标题/关键词 → 适配器（优先命中极速箱同名能力） */
export function resolveAdapter(title: string, section: string): AdapterId {
  const t = title.toLowerCase();
  const rules: [RegExp, AdapterId][] = [
    [/json.*格式化|json.*美化|json.*校验|json.*解析/, "json_formatter"],
    [/json.*转|转.*json|yaml|xml.*json|csv.*json/, "json_converter"],
    [/yml|properties/, "yml_properties_converter"],
    [/jwt/, "jwt_decoder"],
    [/url编码|url解码|url编解码|urlencode/, "url_encoder"],
    [/unicode/, "unicode_converter"],
    [/时间戳/, "timestamp_converter"],
    [/时区/, "timezone_converter"],
    [/日期差|日期计算/, "date_calculator"],
    [/cron/, "cron_generator"],
    [/正则/, "regex_tester"],
    [/字数|字符统计/, "text_counter"],
    [/去空格|去换行|去空白/, "text_space_stripper"],
    [/密码生成|随机密码/, "password_generator"],
    [/进制/, "number_base_converter"],
    [/子网|cidr|掩码/, "subnet_calculator"],
    [/md5|sha|aes|哈希|hash|base64|加密|解密/, "crypto_tools"],
    [/编码转换|encoding/, "encoding_converter"],
    [/颜色|rgb|hex|hsl/, "color_tools"],
    [/渐变|gradient/, "css_gradient_generator"],
    [/html.*markdown|markdown.*html|html↔md/, "html_markdown_converter"],
    [/代码格式化|美化.*代码|js美化|css压缩|sql格式化/, "code_formatter"],
    [/图片压缩|压缩图片/, "image_compressor"],
    [/水印/, "image_watermark"],
    [/base64.*图|图.*base64/, "base64_to_image"],
    [/二维码|qrcode|条形码/, "qrcode_generator"],
    [/pdf.*合并|合并.*pdf|pdf.*拆分|拆分.*pdf|pdf.*分割/, "pdf_manager"],
    [/pdf.*压缩/, "pdf_compressor"],
  ];
  for (const [re, id] of rules) if (re.test(t) || re.test(title)) return id;
  if (section === "pdf") return "pdf_manager";
  if (section === "crypto") return "crypto_tools";
  if (section === "dev") return "json_formatter";
  if (section === "style") return "css_gradient_generator";
  if (section === "image" || section === "qrcode") return "image_compressor";
  if (section === "text" || section === "convert") return "text_counter";
  if (section === "net") return "subnet_calculator";
  if (section === "datetime") return "timestamp_converter";
  if (section === "finance" || section === "calc") return "number_base_converter";
  return "generic_ref";
}

export function mountFromJisuxiang(
  host: HTMLElement,
  title: string,
  section: string,
  id: string,
) {
  const adapter = resolveAdapter(title, section);
  const mount = mounts[adapter] || mounts.generic_ref;
  mount(host, title, id);
}

type MountFn = (host: HTMLElement, title: string, id: string) => void;

const mounts: Record<AdapterId, MountFn> = {
  json_formatter: (host, title) => {
    // 参考 json_formatter/page.tsx formatJson
    const root = shell(title, `${SOURCE}/json_formatter`);
    const input = ta("粘贴 JSON");
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const pretty = btn("格式化");
    const minify = btn("压缩");
    root.append(el("label", { text: "输入" }), input, el("div", { className: "actions" }, [pretty, minify]), el("label", { text: "输出" }), out, msg);
    host.replaceChildren(root);
    const run = (compress: boolean) => {
      try {
        const obj = JSON.parse(input.value);
        out.value = JSON.stringify(obj, null, compress ? 0 : 2);
        setMsg(msg, "有效 JSON");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "解析失败", true);
      }
    };
    pretty.onclick = () => run(false);
    minify.onclick = () => run(true);
  },

  url_encoder: (host, title) => {
    // 参考 url_encoder/page.tsx encodeURI / encodeURIComponent
    const root = shell(title, `${SOURCE}/url_encoder`);
    const input = ta();
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const mode = el("select") as HTMLSelectElement;
    mode.append(el("option", { value: "component", text: "encodeURIComponent" }), el("option", { value: "uri", text: "encodeURI" }));
    const enc = btn("编码");
    const dec = btn("解码");
    root.append(el("label", { text: "模式" }), mode, el("label", { text: "输入" }), input, el("div", { className: "actions" }, [enc, dec]), out, msg);
    host.replaceChildren(root);
    enc.onclick = () => {
      try {
        out.value = mode.value === "uri" ? encodeURI(input.value) : encodeURIComponent(input.value);
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
    dec.onclick = () => {
      try {
        out.value = mode.value === "uri" ? decodeURI(input.value) : decodeURIComponent(input.value);
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  timestamp_converter: (host, title) => {
    // 参考 timestamp_converter/page.tsx
    const root = shell(title, `${SOURCE}/timestamp_converter`);
    const input = el("input", { type: "text", placeholder: "10/13 位时间戳或日期字符串" }) as HTMLInputElement;
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const now = btn("现在");
    const run = btn("转换");
    root.append(el("label", { text: "输入" }), input, el("div", { className: "actions" }, [now, run]), out, msg);
    host.replaceChildren(root);
    now.onclick = () => {
      input.value = String(Math.floor(Date.now() / 1000));
    };
    run.onclick = () => {
      try {
        const v = input.value.trim();
        let d: Date;
        if (/^\d{10}$/.test(v)) d = new Date(Number(v) * 1000);
        else if (/^\d{13}$/.test(v)) d = new Date(Number(v));
        else d = new Date(v);
        if (Number.isNaN(d.getTime())) throw new Error("无法解析");
        out.value = [
          `本地: ${d.toLocaleString()}`,
          `ISO: ${d.toISOString()}`,
          `秒: ${Math.floor(d.getTime() / 1000)}`,
          `毫秒: ${d.getTime()}`,
        ].join("\n");
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  encoding_converter: (host, title) => {
    // 参考 encoding_converter：常用 base64 / utf8
    const root = shell(title, `${SOURCE}/encoding_converter`);
    const input = ta();
    const out = ta();
    const msg = el("p", { className: "msg" });
    const b64e = btn("→ Base64");
    const b64d = btn("Base64 →");
    root.append(input, el("div", { className: "actions" }, [b64e, b64d]), out, msg);
    host.replaceChildren(root);
    b64e.onclick = () => {
      out.value = btoa(unescape(encodeURIComponent(input.value)));
      setMsg(msg, "完成");
    };
    b64d.onclick = () => {
      try {
        out.value = decodeURIComponent(escape(atob(input.value)));
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  unicode_converter: (host, title) => {
    const root = shell(title, `${SOURCE}/unicode_converter`);
    const input = ta();
    const out = ta();
    const msg = el("p", { className: "msg" });
    const toU = btn("中文 → \\u");
    const fromU = btn("\\u → 中文");
    root.append(input, el("div", { className: "actions" }, [toU, fromU]), out, msg);
    host.replaceChildren(root);
    toU.onclick = () => {
      out.value = [...input.value].map((c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")).join("");
      setMsg(msg, "完成");
    };
    fromU.onclick = () => {
      out.value = input.value.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
      setMsg(msg, "完成");
    };
  },

  crypto_tools: (host, title) => {
    // 参考 crypto_tools/page.tsx（CryptoJS）
    const root = shell(title, `${SOURCE}/crypto_tools`);
    const input = ta();
    const key = el("input", { type: "text", placeholder: "AES 密钥（可选）" }) as HTMLInputElement;
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const actions = el("div", { className: "actions" });
    const algs = ["MD5", "SHA1", "SHA256", "SHA512", "Base64", "AES-Enc", "AES-Dec"] as const;
    host.replaceChildren(root);
    root.append(el("label", { text: "输入" }), input, el("label", { text: "密钥" }), key, actions, out, msg);
    for (const a of algs) {
      const b = btn(a);
      actions.append(b);
      b.onclick = async () => {
        try {
          const CryptoJS = await dynImport("crypto-js");
          const s = input.value;
          let r = "";
          if (a === "MD5") r = CryptoJS.MD5(s).toString();
          else if (a === "SHA1") r = CryptoJS.SHA1(s).toString();
          else if (a === "SHA256") r = CryptoJS.SHA256(s).toString();
          else if (a === "SHA512") r = CryptoJS.SHA512(s).toString();
          else if (a === "Base64") r = CryptoJS.enc.Base64.stringify(CryptoJS.enc.Utf8.parse(s));
          else if (a === "AES-Enc") r = CryptoJS.AES.encrypt(s, key.value || "key").toString();
          else r = CryptoJS.AES.decrypt(s, key.value || "key").toString(CryptoJS.enc.Utf8);
          out.value = r;
          setMsg(msg, "完成");
        } catch (e) {
          setMsg(msg, e instanceof Error ? e.message : "需要依赖 crypto-js", true);
        }
      };
    }
  },

  jwt_decoder: (host, title) => {
    const root = shell(title, `${SOURCE}/jwt_decoder`);
    const input = ta("粘贴 JWT");
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const run = btn("解析");
    root.append(input, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      try {
        const parts = input.value.trim().split(".");
        if (parts.length < 2) throw new Error("无效 JWT");
        const dec = (p: string) =>
          JSON.parse(decodeURIComponent(escape(atob(p.replace(/-/g, "+").replace(/_/g, "/")))));
        out.value = JSON.stringify({ header: dec(parts[0]), payload: dec(parts[1]) }, null, 2);
        setMsg(msg, "完成（不验签）");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  regex_tester: (host, title) => {
    const root = shell(title, `${SOURCE}/regex_tester`);
    const pattern = el("input", { type: "text", placeholder: "正则" }) as HTMLInputElement;
    const flags = el("input", { type: "text", value: "g" }) as HTMLInputElement;
    const input = ta("测试文本");
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    const run = btn("测试");
    root.append(el("label", { text: "正则" }), pattern, el("label", { text: "标志" }), flags, input, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      try {
        const re = new RegExp(pattern.value, flags.value);
        const hits = [...input.value.matchAll(re)].map((m) => ({ match: m[0], index: m.index }));
        out.value = JSON.stringify(hits, null, 2);
        setMsg(msg, `匹配 ${hits.length} 处`);
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  text_counter: (host, title) => {
    // 参考 text_counter/page.tsx countText
    const root = shell(title, `${SOURCE}/text_counter`);
    const input = ta();
    const out = ta();
    out.readOnly = true;
    const msg = el("p", { className: "msg" });
    root.append(input, out, msg);
    host.replaceChildren(root);
    const countText = (value: string) => {
      if (!value) {
        out.value = "{}";
        return;
      }
      const characters = value.length;
      const charactersNoSpaces = value.replace(/\s/g, "").length;
      const chineseCharacters = (value.match(/[\u4e00-\u9fff]/g) || []).length;
      const englishWords = (value.match(/[A-Za-z]+/g) || []).length;
      const lines = value.split(/\r?\n/).length;
      const paragraphs = value.split(/\n\s*\n/).filter(Boolean).length;
      const sentences = (value.match(/[^.!?。！？]+[.!?。！？]+/g) || []).length;
      out.value = JSON.stringify(
        { characters, charactersNoSpaces, chineseCharacters, englishWords, lines, paragraphs, sentences },
        null,
        2,
      );
      setMsg(msg, "已统计");
    };
    input.addEventListener("input", () => countText(input.value));
  },

  text_space_stripper: (host, title) => {
    const root = shell(title, `${SOURCE}/text_space_stripper`);
    const input = ta();
    const out = ta();
    const msg = el("p", { className: "msg" });
    const run = btn("去除空白/换行");
    root.append(input, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      out.value = input.value.replace(/\s+/g, "");
      setMsg(msg, "完成");
    };
  },

  password_generator: (host, title) => {
    // 参考 password_generator/page.tsx charset + crypto.getRandomValues
    const root = shell(title, `${SOURCE}/password_generator`);
    const len = el("input", { type: "number", value: "16" }) as HTMLInputElement;
    const out = ta();
    const msg = el("p", { className: "msg" });
    const run = btn("生成 10 条");
    root.append(el("label", { text: "长度" }), len, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      const n = Math.min(128, Math.max(4, Number(len.value) || 16));
      const pool = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
      const lines: string[] = [];
      for (let k = 0; k < 10; k++) {
        const arr = new Uint32Array(n);
        crypto.getRandomValues(arr);
        lines.push([...arr].map((x) => pool[x % pool.length]).join(""));
      }
      out.value = lines.join("\n");
      setMsg(msg, "完成");
    };
  },

  number_base_converter: (host, title) => {
    const root = shell(title, `${SOURCE}/number_base_converter`);
    const input = el("input", { type: "text", value: "255" }) as HTMLInputElement;
    const from = el("input", { type: "number", value: "10" }) as HTMLInputElement;
    const out = ta();
    const run = btn("转换");
    const msg = el("p", { className: "msg" });
    root.append(el("label", { text: "数值" }), input, el("label", { text: "源进制" }), from, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      try {
        const n = parseInt(input.value, Number(from.value));
        if (Number.isNaN(n)) throw new Error("解析失败");
        out.value = JSON.stringify({ dec: n, bin: n.toString(2), oct: n.toString(8), hex: n.toString(16) }, null, 2);
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  subnet_calculator: (host, title) => {
    // 参考 subnet_calculator/page.tsx 纯函数
    const ipToInt = (ip: string): number | null => {
      const parts = ip.trim().split(".");
      if (parts.length !== 4) return null;
      let n = 0;
      for (const part of parts) {
        if (!/^\d{1,3}$/.test(part)) return null;
        const v = parseInt(part, 10);
        if (v > 255) return null;
        n = n * 256 + v;
      }
      return n;
    };
    const intToIp = (n: number) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");
    const maskFromPrefix = (prefix: number) => {
      if (prefix === 0) return 0;
      if (prefix === 32) return 4294967295;
      return (2 ** prefix - 1) * 2 ** (32 - prefix);
    };
    const root = shell(title, `${SOURCE}/subnet_calculator`);
    const input = el("input", { type: "text", value: "192.168.1.10" }) as HTMLInputElement;
    const mask = el("input", { type: "text", value: "24" }) as HTMLInputElement;
    const out = ta();
    out.readOnly = true;
    const run = btn("计算");
    const msg = el("p", { className: "msg" });
    root.append(el("label", { text: "IP" }), input, el("label", { text: "前缀/掩码" }), mask, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      const ip = ipToInt(input.value);
      let prefix = Number(mask.value.replace(/^\//, ""));
      if (mask.value.includes(".")) {
        const mi = ipToInt(mask.value);
        prefix = -1;
        if (mi !== null) {
          for (let p = 0; p <= 32; p++) if (maskFromPrefix(p) === mi) prefix = p;
        }
      }
      if (ip === null || !(prefix >= 0 && prefix <= 32)) {
        setMsg(msg, "输入无效", true);
        return;
      }
      const m = maskFromPrefix(prefix);
      const size = 2 ** (32 - prefix);
      const network = Math.floor(ip / size) * size;
      const broadcast = network + size - 1;
      out.value = JSON.stringify(
        {
          network: intToIp(network),
          broadcast: intToIp(broadcast),
          mask: intToIp(m),
          firstHost: intToIp(prefix >= 31 ? network : network + 1),
          lastHost: intToIp(prefix >= 31 ? broadcast : broadcast - 1),
          usable: prefix >= 31 ? (prefix === 32 ? 1 : 2) : size - 2,
        },
        null,
        2,
      );
      setMsg(msg, "完成");
    };
  },

  cron_generator: (host, title) => {
    const root = shell(title, `${SOURCE}/cron_generator`);
    const fields = ["*", "*", "*", "*", "*"].map(() => el("input", { type: "text", value: "*" }) as HTMLInputElement);
    const labels = ["分", "时", "日", "月", "周"];
    const out = el("input", { type: "text" }) as HTMLInputElement;
    const run = btn("生成");
    const msg = el("p", { className: "msg" });
    labels.forEach((lb, i) => {
      root.append(el("label", { text: lb }), fields[i]);
    });
    root.append(el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      out.value = fields.map((f) => f.value.trim() || "*").join(" ");
      setMsg(msg, "五段 Cron");
    };
  },

  date_calculator: (host, title) => {
    const root = shell(title, `${SOURCE}/date_calculator`);
    const a = el("input", { type: "date" }) as HTMLInputElement;
    const b = el("input", { type: "date" }) as HTMLInputElement;
    const out = ta();
    const run = btn("计算差值");
    const msg = el("p", { className: "msg" });
    root.append(el("label", { text: "日期 A" }), a, el("label", { text: "日期 B" }), b, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      const da = new Date(a.value);
      const db = new Date(b.value);
      const days = Math.round((db.getTime() - da.getTime()) / 86400000);
      out.value = `相差 ${days} 天`;
      setMsg(msg, "完成");
    };
  },

  timezone_converter: (host, title) => {
    const root = shell(title, `${SOURCE}/timezone_converter`);
    const input = el("input", { type: "datetime-local" }) as HTMLInputElement;
    const out = ta();
    const run = btn("显示多时区");
    const msg = el("p", { className: "msg" });
    root.append(input, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      const d = new Date(input.value || Date.now());
      const zones = ["UTC", "Asia/Shanghai", "America/New_York", "Europe/London"];
      out.value = zones.map((z) => `${z}: ${d.toLocaleString("zh-CN", { timeZone: z })}`).join("\n");
      setMsg(msg, "完成");
    };
  },

  color_tools: (host, title) => {
    const root = shell(title, `${SOURCE}/color_tools`);
    const input = el("input", { type: "color", value: "#2dd4bf" }) as HTMLInputElement;
    const text = el("input", { type: "text", value: "#2dd4bf" }) as HTMLInputElement;
    const out = ta();
    const msg = el("p", { className: "msg" });
    const sync = () => {
      text.value = input.value;
      const hex = input.value;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      out.value = JSON.stringify({ hex, rgb: `rgb(${r},${g},${b})`, r, g, b }, null, 2);
    };
    input.oninput = sync;
    text.onchange = () => {
      input.value = text.value;
      sync();
    };
    root.append(input, text, out, msg);
    host.replaceChildren(root);
    sync();
  },

  css_gradient_generator: (host, title) => {
    const root = shell(title, `${SOURCE}/css_gradient_generator`);
    const c1 = el("input", { type: "color", value: "#0c0f12" }) as HTMLInputElement;
    const c2 = el("input", { type: "color", value: "#2dd4bf" }) as HTMLInputElement;
    const prev = el("div");
    prev.style.cssText = "height:80px;border-radius:8px;border:1px solid var(--line);margin:0.5rem 0";
    const out = ta();
    const run = btn("生成");
    root.append(c1, c2, el("div", { className: "actions" }, [run]), prev, out);
    host.replaceChildren(root);
    run.onclick = () => {
      const css = `linear-gradient(135deg, ${c1.value}, ${c2.value})`;
      prev.style.background = css;
      out.value = `background: ${css};`;
    };
  },

  html_markdown_converter: (host, title) => {
    const root = shell(title, `${SOURCE}/html_markdown_converter`);
    const input = ta("HTML 或 Markdown");
    const out = ta();
    const msg = el("p", { className: "msg" });
    const toMd = btn("HTML → MD（简化）");
    const toHtml = btn("MD → HTML（简化）");
    root.append(input, el("div", { className: "actions" }, [toMd, toHtml]), out, msg);
    host.replaceChildren(root);
    toMd.onclick = () => {
      out.value = input.value
        .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n")
        .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n")
        .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "");
      setMsg(msg, "简化转换（完整版见极速箱 turndown）");
    };
    toHtml.onclick = () => {
      out.value = input.value
        .split(/\n/)
        .map((l) => {
          if (l.startsWith("# ")) return `<h1>${l.slice(2)}</h1>`;
          if (l.startsWith("## ")) return `<h2>${l.slice(3)}</h2>`;
          return l ? `<p>${l}</p>` : "";
        })
        .join("\n");
      setMsg(msg, "简化转换（完整版见极速箱 marked）");
    };
  },

  yml_properties_converter: (host, title) => {
    const root = shell(title, `${SOURCE}/yml_properties_converter`);
    const input = ta("key: value 或 key=value");
    const out = ta();
    const msg = el("p", { className: "msg" });
    const toProp = btn("YAML行 → properties");
    const toYml = btn("properties → YAML行");
    root.append(input, el("div", { className: "actions" }, [toProp, toYml]), out, msg);
    host.replaceChildren(root);
    toProp.onclick = () => {
      out.value = input.value
        .split(/\n/)
        .map((l) => l.replace(/^\s*([^:#]+)\s*:\s*(.*)$/, "$1=$2"))
        .join("\n");
      setMsg(msg, "完成");
    };
    toYml.onclick = () => {
      out.value = input.value
        .split(/\n/)
        .map((l) => l.replace(/^([^=]+)=(.*)$/, "$1: $2"))
        .join("\n");
      setMsg(msg, "完成");
    };
  },

  json_converter: (host, title) => {
    // 参考 json_converter：JSON ↔ 文本行
    const root = shell(title, `${SOURCE}/json_converter`);
    const input = ta("JSON 数组或对象");
    const out = ta();
    const msg = el("p", { className: "msg" });
    const toCsv = btn("数组 → CSV(简化)");
    root.append(input, el("div", { className: "actions" }, [toCsv]), out, msg);
    host.replaceChildren(root);
    toCsv.onclick = () => {
      try {
        const data = JSON.parse(input.value);
        if (!Array.isArray(data) || !data.length) throw new Error("需要非空数组");
        const keys = Object.keys(data[0]);
        const lines = [keys.join(",")].concat(
          data.map((row) => keys.map((k) => JSON.stringify(row[k] ?? "")).join(",")),
        );
        out.value = lines.join("\n");
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  code_formatter: (host, title) => {
    const root = shell(title, `${SOURCE}/code_formatter`);
    const input = ta("JSON / 简单格式化");
    const out = ta();
    const run = btn("尝试 JSON 美化");
    const msg = el("p", { className: "msg" });
    root.append(input, el("div", { className: "actions" }, [run]), out, msg);
    host.replaceChildren(root);
    run.onclick = () => {
      try {
        out.value = JSON.stringify(JSON.parse(input.value), null, 2);
        setMsg(msg, "完成");
      } catch {
        out.value = input.value;
        setMsg(msg, "非 JSON，已原样输出（完整多语言格式化见极速箱）", true);
      }
    };
  },

  image_compressor: (host, title) => {
    // 参考 image_compressor：Canvas 压缩（极速箱用 compressorjs，此处同等本地压缩）
    const root = shell(title, `${SOURCE}/image_compressor`);
    const input = el("input", { type: "file", accept: "image/*" }) as HTMLInputElement;
    const canvas = el("canvas") as HTMLCanvasElement;
    canvas.style.maxWidth = "100%";
    const msg = el("p", { className: "msg" });
    const run = btn("压缩为 WebP");
    root.append(input, el("div", { className: "actions" }, [run]), canvas, msg);
    host.replaceChildren(root);
    run.onclick = async () => {
      const f = input.files?.[0];
      if (!f) return setMsg(msg, "请选择图片", true);
      const bmp = await createImageBitmap(f);
      const max = 1280;
      const scale = Math.min(1, max / bmp.width);
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (b) => {
          if (!b) return setMsg(msg, "失败", true);
          const a = el("a", { href: URL.createObjectURL(b), download: "compressed.webp" });
          a.click();
          setMsg(msg, `完成 ${Math.round(b.size / 1024)} KB`);
        },
        "image/webp",
        0.75,
      );
    };
  },

  image_watermark: (host, title) => {
    const root = shell(title, `${SOURCE}/image_watermark`);
    const input = el("input", { type: "file", accept: "image/*" }) as HTMLInputElement;
    const text = el("input", { type: "text", value: "WATERMARK" }) as HTMLInputElement;
    const canvas = el("canvas") as HTMLCanvasElement;
    const run = btn("加水印下载");
    const msg = el("p", { className: "msg" });
    root.append(input, text, el("div", { className: "actions" }, [run]), canvas, msg);
    host.replaceChildren(root);
    run.onclick = async () => {
      const f = input.files?.[0];
      if (!f) return setMsg(msg, "请选择图片", true);
      const bmp = await createImageBitmap(f);
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(bmp, 0, 0);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.font = `${Math.max(24, bmp.width / 15)}px sans-serif`;
      ctx.fillText(text.value, bmp.width * 0.2, bmp.height * 0.5);
      canvas.toBlob((b) => {
        if (!b) return;
        el("a", { href: URL.createObjectURL(b), download: "watermarked.png" }).click();
        setMsg(msg, "完成");
      });
    };
  },

  base64_to_image: (host, title) => {
    const root = shell(title, `${SOURCE}/base64_to_image`);
    const input = ta("data:image/...;base64,... 或纯 base64");
    const file = el("input", { type: "file", accept: "image/*" }) as HTMLInputElement;
    const img = el("img") as HTMLImageElement;
    img.style.maxWidth = "100%";
    const msg = el("p", { className: "msg" });
    const toImg = btn("Base64 → 预览");
    const toB64 = btn("图片 → Base64");
    root.append(input, el("div", { className: "actions" }, [toImg]), file, el("div", { className: "actions" }, [toB64]), img, msg);
    host.replaceChildren(root);
    toImg.onclick = () => {
      const v = input.value.trim();
      img.src = v.startsWith("data:") ? v : `data:image/png;base64,${v}`;
      setMsg(msg, "已预览");
    };
    toB64.onclick = async () => {
      const f = file.files?.[0];
      if (!f) return setMsg(msg, "请选择图片", true);
      const buf = await f.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      input.value = `data:${f.type};base64,${b64}`;
      setMsg(msg, "完成");
    };
  },

  qrcode_generator: (host, title) => {
    // 极速箱用 react-qrcode-logo；此处动态加载 qrcode 库若存在，否则提示安装
    const root = shell(title, `${SOURCE}/qrcode_generator`);
    const input = ta("内容");
    const canvas = el("canvas") as HTMLCanvasElement;
    const msg = el("p", { className: "msg" });
    const run = btn("生成");
    root.append(input, el("div", { className: "actions" }, [run]), canvas, msg);
    host.replaceChildren(root);
    run.onclick = async () => {
      try {
        const QR = await dynImport("qrcode");
        await QR.toCanvas(canvas, input.value || "hello", { width: 256 });
        setMsg(msg, "完成");
      } catch {
        setMsg(msg, "请在站点安装依赖 qrcode（pnpm add qrcode）", true);
      }
    };
  },

  pdf_manager: (host, title) => {
    // 参考 pdf_manager/page.tsx：pdf-lib 合并/按页拆分
    const root = shell(title, `${SOURCE}/pdf_manager`);
    const mode = el("select") as HTMLSelectElement;
    mode.append(el("option", { value: "merge", text: "合并" }), el("option", { value: "split", text: "拆分(每页)" }));
    const input = el("input", { type: "file", accept: "application/pdf,.pdf" }) as HTMLInputElement;
    input.multiple = true;
    const msg = el("p", { className: "msg" });
    const run = btn("执行并下载");
    root.append(el("label", { text: "模式" }), mode, el("label", { text: "PDF" }), input, el("div", { className: "actions" }, [run]), msg);
    host.replaceChildren(root);
    run.onclick = async () => {
      try {
        const { PDFDocument } = await dynImport("pdf-lib");
        const files = [...(input.files || [])];
        if (!files.length) return setMsg(msg, "请选择文件", true);
        if (mode.value === "merge") {
          const out = await PDFDocument.create();
          for (const f of files) {
            const doc = await PDFDocument.load(await f.arrayBuffer());
            const pages = await out.copyPages(doc, doc.getPageIndices());
            pages.forEach((p) => out.addPage(p));
          }
          const bytes = await out.save();
          downloadPdf(bytes, "merged.pdf");
        } else {
          const doc = await PDFDocument.load(await files[0].arrayBuffer());
          for (let i = 0; i < doc.getPageCount(); i++) {
            const one = await PDFDocument.create();
            const [p] = await one.copyPages(doc, [i]);
            one.addPage(p);
            downloadPdf(await one.save(), `page-${i + 1}.pdf`);
          }
        }
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "需要 pdf-lib", true);
      }
    };
  },

  pdf_compressor: (host, title) => {
    const root = shell(title, `${SOURCE}/pdf_compressor`);
    const input = el("input", { type: "file", accept: "application/pdf,.pdf" }) as HTMLInputElement;
    const msg = el("p", { className: "msg" });
    const run = btn("重保存优化");
    root.append(input, el("div", { className: "actions" }, [run]), msg);
    host.replaceChildren(root);
    run.onclick = async () => {
      try {
        const f = input.files?.[0];
        if (!f) return setMsg(msg, "请选择文件", true);
        const { PDFDocument } = await dynImport("pdf-lib");
        const doc = await PDFDocument.load(await f.arrayBuffer());
        const bytes = await doc.save({ useObjectStreams: true });
        downloadPdf(bytes, "compressed.pdf");
        setMsg(msg, `原 ${Math.round(f.size / 1024)}KB → ${Math.round(bytes.length / 1024)}KB`);
      } catch (e) {
        setMsg(msg, e instanceof Error ? e.message : "失败", true);
      }
    };
  },

  generic_ref: (host, title, id) => {
    // 无直接对应极速箱页面时：复用 text_counter + crypto 入口，并标明待对齐参考源
    const root = shell(title, `${SOURCE}（近邻适配 / ${id}）`);
    const input = ta("输入内容后可统计或哈希（算法同 crypto_tools / text_counter）");
    const out = ta();
    const msg = el("p", { className: "msg" });
    const c1 = btn("字数统计");
    const c2 = btn("SHA256(CryptoJS)");
    root.append(input, el("div", { className: "actions" }, [c1, c2]), out, msg);
    host.replaceChildren(root);
    c1.onclick = () => {
      const v = input.value;
      out.value = JSON.stringify({ chars: v.length, lines: v.split(/\n/).length }, null, 2);
      setMsg(msg, "完成");
    };
    c2.onclick = async () => {
      try {
        const CryptoJS = await dynImport("crypto-js");
        out.value = CryptoJS.SHA256(input.value).toString();
        setMsg(msg, "完成");
      } catch (e) {
        setMsg(msg, "需要 crypto-js", true);
      }
    };
  },
};

function downloadPdf(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  el("a", { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

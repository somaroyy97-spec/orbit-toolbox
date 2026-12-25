const formats = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 8 });
export function solve(s: string, degrees: boolean) {
  const input = s
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replace(/\s/g, "")
    .toLowerCase();
  if (!input || input.length > 250) throw Error("Enter an expression");
  let i = 0;
  const take = (v: string) => {
    if (input.startsWith(v, i)) {
      i += v.length;
      return true;
    }
    return false;
  };
  function atom(): number {
    let n: number;
    const token = input.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/);
    if (token) {
      i += token[0].length;
      n = Number(token[0]);
    } else if (take("π") || take("pi")) n = Math.PI;
    else if (take("e")) n = Math.E;
    else {
      const fn = input.slice(i).match(/^[a-z]+/)?.[0] || "";
      i += fn.length;
      if (!take("(")) throw Error("Expected a number or (");
      n = add();
      if (!take(")")) throw Error("Missing )");
      const a = degrees ? Math.PI / 180 : 1;
      switch (fn) {
        case "":
          break;
        case "sin":
          n = Math.sin(n * a);
          break;
        case "cos":
          n = Math.cos(n * a);
          break;
        case "tan":
          n = Math.abs(Math.cos(n * a)) < 1e-14 ? NaN : Math.tan(n * a);
          break;
        case "asin":
          n = Math.asin(n) / a;
          break;
        case "acos":
          n = Math.acos(n) / a;
          break;
        case "atan":
          n = Math.atan(n) / a;
          break;
        case "sqrt":
          n = Math.sqrt(n);
          break;
        case "ln":
          n = Math.log(n);
          break;
        case "log":
          n = Math.log10(n);
          break;
        case "abs":
          n = Math.abs(n);
          break;
        default:
          throw Error("Unknown function");
      }
    }
    while (true) {
      if (take("%")) n /= 100;
      else if (take("!")) {
        if (n < 0 || n > 170 || !Number.isInteger(n))
          throw Error("Use an integer from 0 to 170");
        let p = 1;
        for (let k = 2; k <= n; k++) p *= k;
        n = p;
      } else return n;
    }
  }
  function power(): number {
    if (take("-")) return -power();
    if (take("+")) return power();
    const n = atom();
    return take("^") ? n ** power() : n;
  }
  function mul() {
    let n = power();
    while (true) {
      if (take("*")) n *= power();
      else if (take("/")) n /= power();
      else return n;
    }
  }
  function add() {
    let n = mul();
    while (true) {
      if (take("+")) n += mul();
      else if (take("-")) n -= mul();
      else return n;
    }
  }
  const result = add();
  if (i !== input.length || !Number.isFinite(result))
    throw Error("Check the expression or domain");
  return Number(result.toPrecision(14));
}
const models: Record<
  string,
  [string[], (...n: number[]) => Record<string, number>]
> = {
  "GST · add tax": [
    ["Base price", "GST %"],
    (p, r) => ({ GST: (p * r) / 100, Total: p * (1 + r / 100) }),
  ],
  "GST · remove tax": [
    ["Inclusive price", "GST %"],
    (p, r) => ({ Base: p / (1 + r / 100), GST: (p * r) / (100 + r) }),
  ],
  "Profit & margin": [
    ["Cost", "Selling price"],
    (c, s) => ({
      Profit: s - c,
      "Margin %": (100 * (s - c)) / s,
      "Markup %": (100 * (s - c)) / c,
    }),
  ],
  "Loan EMI": [
    ["Loan amount", "Annual rate %", "Months"],
    (p, r, n) => {
      let m = r / 1200;
      let e = m ? (p * m) / (1 - (1 + m) ** -n) : p / n;
      return {
        "Monthly EMI": e,
        "Total interest": e * n - p,
        "Total paid": e * n,
      };
    },
  ],
  Discount: [
    ["List price", "Discount %"],
    (p, r) => ({ Savings: (p * r) / 100, "Net price": p * (1 - r / 100) }),
  ],
  "Simple interest": [
    ["Principal", "Annual rate %", "Years"],
    (p, r, t) => ({
      Interest: (p * r * t) / 100,
      Total: p * (1 + (r * t) / 100),
    }),
  ],
  "Compound interest": [
    ["Principal", "Annual rate %", "Years", "Compounds per year"],
    (p, r, t, n) => {
      let a = p * (1 + r / 100 / n) ** (t * n);
      return { Interest: a - p, Total: a };
    },
  ],
  "Break-even": [
    ["Fixed cost", "Unit price", "Unit cost"],
    (f, p, c) => {
      if (p <= c) throw Error("Price must exceed variable cost");
      return { Units: Math.ceil(f / (p - c)) };
    },
  ],
  "Return on investment": [
    ["Investment", "Final value"],
    (p, f) => ({ Gain: f - p, "ROI %": (100 * (f - p)) / p }),
  ],
  "Percentage change": [
    ["Initial value", "Final value"],
    (a, b) => ({ "Change %": (100 * (b - a)) / a }),
  ],
};
export function calculate(name: string, root: HTMLElement) {
  if (name === "Business calculator") {
    root.innerHTML =
      "<label>Calculation<select>" +
      Object.keys(models)
        .map((m) => "<option>" + m + "</option>")
        .join("") +
      '</select></label><div class="fields"></div><button class="primary">Calculate</button><output>Enter amounts in the same currency.</output>';
    const select = root.querySelector("select")!,
      output = root.querySelector("output")!;
    function update() {
      root.querySelector(".fields")!.innerHTML = models[select.value][0]
        .map(
          (t) =>
            "<label>" +
            t +
            "<input type=number min=0 step=any required></label>",
        )
        .join("");
      output.textContent = "Enter amounts in the same currency.";
    }
    select.onchange = update;
    update();
    root.querySelector("button")!.onclick = () => {
      try {
        const [labels, fn] = models[select.value];
        const v = Array.from(root.querySelectorAll("input"), (e, i) => {
          let x = e.valueAsNumber;
          if (
            !Number.isFinite(x) ||
            x < 0 ||
            (/Months|Compounds/.test(labels[i]) &&
              (!Number.isInteger(x) || x === 0)) ||
            (labels[i] === "Discount %" && x > 100)
          )
            throw Error("Check " + labels[i]);
          return x;
        });
        output.textContent = Object.entries(fn(...v))
          .map(([k, x]) => {
            if (!Number.isFinite(x))
              throw Error("Check for a zero denominator");
            return k + "   " + formats.format(x);
          })
          .join("\n");
      } catch (e) {
        output.textContent = (e as Error).message;
      }
    };
    return () => {};
  }
  let degrees = true,
    memory = 0;
  const keys = [
    "MC",
    "MR",
    "M+",
    "M-",
    ...(name.startsWith("Scientific")
      ? [
          "DEG",
          "sin",
          "cos",
          "tan",
          "π",
          "asin",
          "acos",
          "atan",
          "e",
          "log",
          "ln",
          "sqrt",
          "^",
          "^2",
          "!",
          "abs",
        ]
      : []),
    "AC",
    "(",
    ")",
    "⌫",
    "7",
    "8",
    "9",
    "÷",
    "4",
    "5",
    "6",
    "×",
    "1",
    "2",
    "3",
    "−",
    "0",
    ".",
    "%",
    "+",
  ];
  root.innerHTML =
    '<input class="readout" inputmode="text" maxlength=250 placeholder="0" aria-label="Expression"><div class="pad">' +
    keys
      .map(
        (k) =>
          '<button class="' +
          (/^[0-9.]$/.test(k) ? "" : "op") +
          '">' +
          k +
          "</button>",
      )
      .join("") +
    '</div><button class="primary">=</button><small>% divides by 100. Press Enter to evaluate.</small><output>History</output>';
  const field = root.querySelector("input")!,
    hint = root.querySelector("small")!,
    history = root.querySelector("output")!;
  const entries: string[] = [];
  function press(b: HTMLButtonElement) {
    const k = b.innerText;
    try {
      hint.textContent = "";
      switch (k) {
        case "AC":
          field.value = "";
          break;
        case "⌫":
          field.value = field.value.slice(0, -1);
          break;
        case "MC":
          memory = 0;
          break;
        case "MR":
          field.value += String(memory);
          break;
        case "M+":
        case "M-":
          memory += (k === "M+" ? 1 : -1) * solve(field.value, degrees);
          hint.textContent = "Memory   " + memory;
          break;
        case "DEG":
        case "RAD":
          degrees = !degrees;
          b.textContent = degrees ? "DEG" : "RAD";
          break;
        case "=": {
          const n = solve(field.value, degrees);
          entries.unshift(field.value + " = " + n);
          history.textContent = entries.slice(0, 8).join("\n");
          field.value = String(n);
          break;
        }
        default:
          field.value += k + (/^[a-z]{2,}$/.test(k) ? "(" : "");
      }
      field.scrollLeft = field.scrollWidth;
    } catch (e) {
      hint.textContent = (e as Error).message;
    }
  }
  root.querySelectorAll("button").forEach((b) => (b.onclick = () => press(b)));
  field.onkeydown = (e) => {
    if (e.key === "Enter")
      root.querySelector<HTMLButtonElement>(".primary")!.click();
  };
  return () => {};
}

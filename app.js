(function () {
  "use strict";

  const config = window.APP_CONFIG || {};
  const configured = Boolean(config.SUPABASE_URL && config.SUPABASE_ANON_KEY);
  const chat = document.getElementById("chat-content");
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const toast = document.getElementById("toast");
  const history = [];
  let latestProducts = [];
  let toastTimer;

  const demoProducts = [
    { id: "demo-1", sku: "FR-1042", name: "Pastilha de Freio Dianteira Cobreq", brand: "Cobreq", category: "Freios", price: 189.9, stock_quantity: 12, fitment: "Toyota Corolla 2015–2019" },
    { id: "demo-2", sku: "SU-2088", name: "Amortecedor Dianteiro Nakata", brand: "Nakata", category: "Suspensão", price: 429.9, stock_quantity: 6, fitment: "Toyota Corolla 2015–2019" },
    { id: "demo-3", sku: "MO-3061", name: "Jogo de Juntas do Motor Sabó", brand: "Sabó", category: "Motor", price: 319.9, stock_quantity: 4, fitment: "Toyota Corolla 2015–2019" },
    { id: "demo-4", sku: "FR-1057", name: "Disco de Freio Dianteiro Fremax", brand: "Fremax", category: "Freios", price: 279.9, stock_quantity: 8, fitment: "Toyota Corolla 2015–2019" },
    { id: "demo-5", sku: "SU-2190", name: "Kit de Batente e Coxim Dianteiro", brand: "Monroe", category: "Suspensão", price: 218.5, stock_quantity: 3, fitment: "Toyota Corolla 2015–2019" }
  ];

  function vehicle() {
    return {
      make: document.getElementById("vehicle-make").value.trim(),
      model: document.getElementById("vehicle-model").value.trim(),
      year: document.getElementById("vehicle-year").value.trim(),
      engine: document.getElementById("vehicle-engine").value.trim()
    };
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("visible"); }, 3000);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function addMessage(text, sender, products) {
    const row = document.createElement("div");
    row.className = "message-row " + (sender === "user" ? "user-row" : "");
    if (sender !== "user") {
      const avatar = document.createElement("div");
      avatar.className = "message-avatar";
      avatar.textContent = "P+";
      row.appendChild(avatar);
    }
    const stack = document.createElement("div");
    stack.className = "message-stack";
    const bubble = document.createElement("div");
    bubble.className = "bubble " + (sender === "user" ? "" : "assistant-bubble");
    bubble.textContent = text;
    stack.appendChild(bubble);
    if (products && products.length) {
      stack.appendChild(renderProducts(products));
    }
    const time = document.createElement("time");
    time.textContent = "Agora";
    stack.appendChild(time);
    row.appendChild(stack);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
  }

  function renderProducts(products) {
    const list = document.createElement("div");
    list.className = "part-list";
    products.forEach(function (product) {
      const card = document.createElement("div");
      card.className = "part-card";
      const price = Number(product.price);
      card.innerHTML = '<div class="part-card-top"><div><strong>' + escapeHtml(product.name) +
        '</strong><small>' + escapeHtml([product.brand, product.sku].filter(Boolean).join(" · ")) +
        '</small><small>Compatibilidade: ' + escapeHtml(product.fitment || "Confirme com nossa equipe") +
        '</small></div><span class="part-price">R$ ' + (Number.isFinite(price) ? price.toFixed(2).replace(".", ",") : "—") +
        '</span></div><span class="stock-tag">' + (Number(product.stock_quantity) > 0 ? "Em estoque · " + Number(product.stock_quantity) + " un." : "Consulte disponibilidade") + "</span>";
      list.appendChild(card);
    });
    const button = document.createElement("button");
    button.className = "order-button";
    button.textContent = "Continuar para pedido";
    button.addEventListener("click", function () { showPaymentOptions(products); });
    list.appendChild(button);
    return list;
  }

  function showPaymentOptions(products) {
    latestProducts = products;
    addMessage("Qual forma de pagamento você prefere? O pedido fica sujeito à confirmação do estoque e do orçamento pela equipe.", "assistant");
    const row = document.createElement("div");
    row.className = "message-row";
    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "P+";
    const stack = document.createElement("div");
    stack.className = "message-stack";
    const options = document.createElement("div");
    options.className = "payment-options";
    ["Pix", "Cartão de crédito", "Cartão de débito", "A combinar"].forEach(function (method) {
      const button = document.createElement("button");
      button.textContent = method;
      button.addEventListener("click", function () { createOrder(method, products); });
      options.appendChild(button);
    });
    stack.appendChild(options);
    row.append(avatar, stack);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
  }

  async function createOrder(paymentMethod, products) {
    if (!configured) {
      addMessage("Pedido de demonstração anotado. Para registrar pedidos reais, conecte o Supabase e publique a função de atendimento.", "assistant");
      return;
    }
    try {
      const response = await invokeFunction({ action: "create_order", payment_method: paymentMethod, products: products.map(function (p) { return { id: p.id, quantity: 1 }; }), vehicle: vehicle() });
      addMessage("Pedido " + (response.order_number || "") + " solicitado com pagamento por " + paymentMethod + ". Nossa equipe vai confirmar estoque, compatibilidade e próximos passos.", "assistant");
    } catch (error) {
      showToast(error.message || "Não foi possível registrar o pedido.");
    }
  }

  async function invokeFunction(payload) {
    const response = await fetch(config.SUPABASE_URL.replace(/\/$/, "") + "/functions/v1/autopecas-atendimento", {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": config.SUPABASE_ANON_KEY, "Authorization": "Bearer " + config.SUPABASE_ANON_KEY },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(result.error || "Falha ao falar com o atendimento.");
    return result;
  }

  function guessCategory(text) {
    const value = text.toLowerCase();
    if (/freio|pastilha|disco|pin[cç]a/.test(value)) return "Freios";
    if (/suspens|amortec|mola|bandeja|coxim/.test(value)) return "Suspensão";
    if (/motor|junta|pist[aã]o|correia|vela|filtro/.test(value)) return "Motor";
    return "";
  }

  function demoReply(text) {
    const category = guessCategory(text);
    const products = demoProducts.filter(function (p) {
      return !category || p.category === category;
    }).slice(0, 3);
    const vehicleText = [vehicle().make, vehicle().model, vehicle().year, vehicle().engine].filter(Boolean).join(" ");
    const vehiclePrompt = vehicleText ? " para " + vehicleText : "";
    if (category) return { text: "Encontrei estas opções de " + category.toLowerCase() + vehiclePrompt + " no catálogo de demonstração. Confirme a aplicação pelo veículo completo antes de fechar o pedido:", products: products };
    return { text: "Posso ajudar com suspensão, freios ou motor. Para indicar a aplicação correta, me diga marca, modelo, ano e motorização do veículo e qual peça ou sintoma você procura.", products: [] };
  }

  async function send(text) {
    const message = text.trim();
    if (!message) return;
    addMessage(message, "user");
    document.getElementById("suggestions").style.display = "none";
    input.value = "";
    const typingRow = document.createElement("div");
    typingRow.className = "message-row";
    typingRow.innerHTML = '<div class="message-avatar">P+</div><div class="message-stack"><div class="bubble assistant-bubble typing"><i></i><i></i><i></i></div></div>';
    chat.appendChild(typingRow);
    chat.scrollTop = chat.scrollHeight;
    try {
      let result;
      if (configured) {
        result = await invokeFunction({ action: "chat", message: message, history: history.slice(-8), vehicle: vehicle() });
      } else {
        await new Promise(function (resolve) { setTimeout(resolve, 450); });
        result = demoReply(message);
      }
      typingRow.remove();
      addMessage(result.reply || result.message || result.text || "Desculpe, não consegui processar sua mensagem.", "assistant", result.products || []);
      history.push({ role: "user", content: message });
      history.push({ role: "assistant", content: result.reply || result.message || result.text || "" });
      if (result.products && result.products.length) latestProducts = result.products;
    } catch (error) {
      typingRow.remove();
      addMessage("Tive um problema ao consultar o catálogo. Tente novamente em instantes ou fale com nossa equipe pelo telefone (11) 3000-1234.", "assistant");
      showToast(error.message || "Falha no atendimento.");
    }
  }

  form.addEventListener("submit", function (event) { event.preventDefault(); send(input.value); });
  document.querySelectorAll(".suggestion").forEach(function (button) {
    button.addEventListener("click", function () { send(button.dataset.prompt); });
  });
  document.querySelector(".attach-button").addEventListener("click", function () { showToast("Envio de fotos estará disponível em breve."); });
}());

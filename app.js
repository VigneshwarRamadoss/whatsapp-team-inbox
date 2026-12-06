(function () {
  "use strict";

  var STORAGE_KEY = "thedot_wa_demo_v1";
  var DEPTS = ["Sales", "Purchase", "Accounts", "Service", "Support", "Office"];
  var NAMES = {
    Sales: ["Priya", "Karthik", "Suresh", "Lavanya", "Vimal", "Nithya"],
    Purchase: ["Meena", "Ganesh", "Revathi"],
    Accounts: ["Divya", "Ramesh K", "Saranya", "Balaji"],
    Service: ["Arun", "Mohan", "Kavitha", "Dinesh", "Anand"],
    Support: ["Janani", "Sathish", "Pooja", "Vignesh"],
    Office: ["Lakshmi", "Raja", "Deepa"]
  };
  var LINE = {
    Sales: "Need quotation for 50 units",
    Purchase: "Sending PO details",
    Accounts: "Payment done, please confirm",
    Service: "Is service available today?",
    Support: "Product is not working",
    Office: "Need invoice copy"
  };

  var custs = [
    "Ramesh Traders", "Anitha", "Bala Stores", "Kumar", "Lakshmi Textiles",
    "Hari Motors", "Jaya", "Selvam & Co", "Fathima", "Murugan Agencies",
    "Priyanka", "Santhosh Mobiles", "Vel Hardware", "Ayesha", "Gokul Traders",
    "Nandhini", "Prakash", "Sri Lakshmi Stores", "Rahul", "Mythili"
  ].map(function (n, i) {
    return {
      name: n,
      phone: "+91 98" + (400 + i * 37) + " " + (31000 + i * 1119)
    };
  });

  var staff = [];
  var chats = [];
  var logs = [];
  var sel = null;
  var view = "admin";
  var mode = "after";
  var clockMin = 540;
  var afterHours = false;
  var searchQuery = "";

  function $(s) {
    return document.querySelector(s);
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function now() {
    var total = clockMin % (24 * 60);
    var h = Math.floor(total / 60);
    var m = total % 60;
    return (h % 12 || 12) + ":" + ("0" + m).slice(-2) + (h < 12 ? " AM" : " PM");
  }

  function makeInitialStaff() {
    var list = [];
    var id = 0;
    DEPTS.forEach(function (d) {
      NAMES[d].forEach(function (n) {
        list.push({ id: ++id, name: n, dept: d, online: true, left: false, handled: 0 });
      });
    });
    return list;
  }

  function S(i) {
    return staff.filter(function (x) { return x.id === i; })[0];
  }

  function sname(i) {
    var s = S(i);
    return s ? s.name + (s.left ? " (left)" : "") : "Unassigned";
  }

  function log(x) {
    logs.unshift({ t: now(), x: x });
  }

  function say(c, f, w, t) {
    clockMin += 2;
    c.msgs.push({ from: f, who: w, text: t, t: now() });
  }

  function getChat(p) {
    var c = chats.filter(function (k) { return k.phone === p; })[0];
    if (!c) {
      var u = custs.filter(function (k) { return k.phone === p; })[0];
      c = { name: u.name, phone: p, step: "new", dept: null, staff: null, msgs: [], hist: [] };
      chats.push(c);
    }
    return c;
  }

  function load(s) {
    return chats.filter(function (k) { return k.staff === s.id; }).length;
  }

  function pick(d) {
    return staff
      .filter(function (s) { return s.dept === d && s.online && !s.left; })
      .sort(function (a, b) { return load(a) - load(b); })[0] || null;
  }

  function assign(c) {
    var s = pick(c.dept);
    if (s) {
      c.staff = s.id;
      s.handled++;
      c.hist.push({ staff: s.id, t: now() });
      say(c, "bot", "Bot", "Connecting you to " + s.name + " from our " + c.dept + " team.");
      log(c.name + " chose " + c.dept + " → " + s.name);
    } else {
      c.staff = null;
      say(c, "bot", "Bot", "Our " + c.dept + " team is busy right now. We will reply soon.");
      log(c.name + " chose " + c.dept + " → nobody online, waiting");
    }
  }

  function retry() {
    if (afterHours) return;
    chats.forEach(function (c) {
      if (c.step === "assigned" && !c.staff) {
        assign(c);
      }
    });
  }

  function reassignOffline(s) {
    chats.forEach(function (k) {
      if (k.staff === s.id) {
        var n = pick(k.dept);
        if (n) {
          k.staff = n.id;
          n.handled++;
          k.hist.push({ staff: n.id, t: now() });
          say(k, "system", "System", s.name + " went offline. Chat moved to " + n.name + ". Full history kept.");
          log(k.name + ": " + s.name + " (offline) → " + n.name);
        } else {
          k.staff = null;
          say(k, "system", "System", s.name + " went offline. Waiting for an online teammate in " + k.dept + ". Full history kept.");
          log(k.name + ": " + s.name + " went offline → waiting for " + k.dept);
        }
      }
    });
  }

  function customerMsg(p, text, skipRender) {
    var c = getChat(p);
    say(c, "cust", c.name, text);

    if (afterHours) {
      if (c.step === "new") {
        say(
          c,
          "bot",
          "Bot",
          "Thanks for messaging us. We are currently closed (office hours: 9:00 AM – 6:00 PM). Your message is saved and our team will reply when we reopen. You can also reply 1 Sales, 2 Purchase, 3 Accounts, 4 Service, 5 Support, 6 Office."
        );
        c.step = "menu";
        log(c.name + " messaged after hours → after-hours reply sent");
      } else if (c.step === "menu") {
        var trimmedAfter = text.trim();
        if (!/^[1-6]$/.test(trimmedAfter)) {
          say(c, "bot", "Bot", "Please reply with a number from the menu.");
          log(c.name + " sent invalid menu reply → prompted again");
        } else {
          var deptAfter = DEPTS[parseInt(trimmedAfter, 10) - 1];
          c.dept = deptAfter;
          c.step = "assigned";
          c.staff = null;
          say(
            c,
            "bot",
            "Bot",
            "Thanks — we've tagged this for our " + deptAfter + " team. We are currently closed (office hours: 9:00 AM – 6:00 PM) and will reply first thing when we reopen."
          );
          log(c.name + " chose " + deptAfter + " after hours → queued for opening");
        }
      } else {
        say(
          c,
          "bot",
          "Bot",
          "Thanks for your message. We are currently closed (office hours: 9:00 AM – 6:00 PM) and our team will reply when we reopen."
        );
        log(c.name + " messaged after hours → after-hours reply sent");
      }
      if (!skipRender) render();
      return;
    }

    if (c.step === "new") {
      say(c, "bot", "Bot", "Welcome. Reply 1 Sales, 2 Purchase, 3 Accounts, 4 Service, 5 Support, 6 Office.");
      c.step = "menu";
      log(c.name + " started a chat → menu sent");
    } else if (c.step === "menu") {
      var trimmed = text.trim();
      if (!/^[1-6]$/.test(trimmed)) {
        say(c, "bot", "Bot", "Please reply with a number from the menu.");
        log(c.name + " sent invalid menu reply → prompted again");
      } else {
        c.dept = DEPTS[parseInt(trimmed, 10) - 1];
        c.step = "assigned";
        assign(c);
      }
    } else if (!c.staff) {
      assign(c);
    }

    if (!skipRender) render();
  }

  function staffReply(text, skipRender) {
    if (!sel) return;
    var c = getChat(sel);
    if (!c.staff) return;
    say(c, "staff", sname(c.staff), text);
    log(sname(c.staff) + " replied to " + c.name);
    if (!skipRender) render();
  }

  function leave(i) {
    var s = S(i);
    if (!s || s.left) return;
    s.left = true;
    s.online = false;
    log(s.name + " (" + s.dept + ") left the company");
    chats.forEach(function (k) {
      if (k.staff === i) {
        var n = pick(k.dept);
        if (n) {
          k.staff = n.id;
          n.handled++;
          k.hist.push({ staff: n.id, t: now() });
          say(k, "system", "System", s.name + " left. Chat moved to " + n.name + ". Full history kept.");
          log(k.name + ": " + s.name + " → " + n.name);
        } else {
          k.staff = null;
          say(k, "system", "System", s.name + " left. Waiting for a teammate.");
          log(k.name + ": " + s.name + " left → waiting for " + k.dept);
        }
      }
    });
    if (view === String(i)) view = "admin";
    render();
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          staff: staff,
          chats: chats,
          logs: logs,
          sel: sel,
          view: view,
          mode: mode,
          clockMin: clockMin,
          afterHours: afterHours
        })
      );
    } catch (e) {
      // Ignore storage quota or privacy-mode errors
    }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.staff) || !Array.isArray(data.chats)) return false;
      staff = data.staff;
      chats = data.chats;
      logs = Array.isArray(data.logs) ? data.logs : [];
      sel = data.sel || null;
      view = data.view || "admin";
      mode = data.mode === "before" ? "before" : "after";
      clockMin = typeof data.clockMin === "number" ? data.clockMin : 540;
      afterHours = Boolean(data.afterHours);
      return true;
    } catch (e) {
      return false;
    }
  }

  function seedDemo() {
    staff = makeInitialStaff();
    chats = [];
    logs = [];
    sel = null;
    view = "admin";
    mode = "after";
    clockMin = 540;
    afterHours = false;
    searchQuery = "";
    var searchEl = $("#search");
    if (searchEl) searchEl.value = "";

    if (location.hash !== "#empty") {
      [
        [0, "1", "Need quotation for 50 units"],
        [1, "4", "Is service available today?"],
        [2, "3", "Payment done, please confirm"],
        [3, "4", "Delivery time?"],
        [4, "4", "Can I book a demo?"]
      ].forEach(function (a) {
        var p = custs[a[0]].phone;
        customerMsg(p, "Hi", true);
        customerMsg(p, a[1], true);
        customerMsg(p, a[2], true);
      });
      sel = custs[1].phone;
      staffReply("Yes, we can visit today at 4 PM.", true);
    }
  }

  function matchesSearch(c, q) {
    if (!q) return true;
    var hay = [
      c.name,
      c.phone,
      c.dept || "",
      sname(c.staff)
    ].join(" ").toLowerCase();
    if (hay.indexOf(q) > -1) return true;
    return c.msgs.some(function (m) {
      return m.text.toLowerCase().indexOf(q) > -1;
    });
  }

  function render() {
    saveState();

    var activeStaff = staff.filter(function (s) { return !s.left; });
    var on = activeStaff.filter(function (s) { return s.online; }).length;
    var idle = activeStaff.filter(function (s) { return s.online && load(s) === 0; }).length;
    var un = chats.filter(function (c) { return c.step === "assigned" && !c.staff; }).length;

    $("#stats").innerHTML = [
      [activeStaff.length, "staff on the number"],
      [on, "online now"],
      [idle, "idle (online, no chats)"],
      [chats.length, "customer chats"],
      [un, "waiting for staff"],
      ["1", "number customers see"]
    ].map(function (a) {
      return '<div class="stat"><b>' + a[0] + "</b><span>" + a[1] + "</span></div>";
    }).join("");

    $("#staff").innerHTML = DEPTS.map(function (d) {
      return (
        "<h3>" + d + "</h3><div class='chips'>" +
        staff.filter(function (s) { return s.dept === d; }).map(function (s) {
          var cls = s.left ? "left" : !s.online ? "off" : load(s) === 0 ? "idle" : "on";
          return (
            '<button type="button" class="chip ' + cls + '" ' +
            (s.left ? "disabled" : "") +
            ' data-t="' + s.id + '">' +
            esc(s.name) + "<i>" + load(s) + "</i></button>"
          );
        }).join("") +
        "</div>"
      );
    }).join("");

    var lv = $("#leaver");
    var lc = lv.value;
    lv.innerHTML = activeStaff.map(function (s) {
      return '<option value="' + s.id + '">' + esc(s.name) + " · " + s.dept + "</option>";
    }).join("");
    if (lc && activeStaff.some(function (s) { return String(s.id) === lc; })) {
      lv.value = lc;
    }

    var v = $("#view");
    v.innerHTML =
      '<option value="admin">Owner (all chats)</option>' +
      activeStaff.map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + " · " + s.dept + "</option>";
      }).join("");
    v.value = view;

    var q = searchQuery.trim().toLowerCase();
    var vis = chats.filter(function (c) {
      return (view === "admin" || c.staff === +view) && matchesSearch(c, q);
    });

    $("#list").innerHTML = vis.length
      ? vis.map(function (c) {
          var l = c.msgs[c.msgs.length - 1];
          return (
            '<button type="button" class="chat ' + (c.phone === sel ? "sel" : "") + '" data-c="' + c.phone + '">' +
            '<div class="chat-top"><b>' + esc(c.name) + '</b><span class="tag ' + (c.staff ? "" : "un") + '">' + esc(sname(c.staff)) + "</span></div>" +
            '<span class="chat-preview">' + esc(l ? l.text : "") + "</span>" +
            "</button>"
          );
        }).join("")
      : '<div class="empty">' + (q ? "No matching chats." : "No chats here yet. Send a customer message.") + "</div>";

    var c = chats.filter(function (k) { return k.phone === sel; })[0];
    $("#ctitle").textContent = c ? c.name + " · " + c.phone + " · " + sname(c.staff) : "Conversation";
    $("#msgs").innerHTML = c
      ? c.msgs.map(function (m) {
          return '<div class="m ' + m.from + '"><i>' + esc(m.who) + " · " + m.t + "</i>" + esc(m.text) + "</div>";
        }).join("")
      : '<div class="empty">Pick a chat.</div>';
    $("#msgs").scrollTop = 1e9;

    var can = Boolean(c && c.staff && (view === "admin" || c.staff === +view));
    $("#rtext").disabled = !can;
    $("#rsend").disabled = !can;

    $("#hist").innerHTML =
      "<tr><th>Customer</th><th>Team</th><th>Staff</th><th>Since</th></tr>" +
      chats.map(function (k) {
        var s = S(k.staff);
        return (
          "<tr><td>" + esc(k.name) + "</td><td>" + (k.dept || "menu") + "</td><td" +
          (s && s.left ? ' class="lf"' : "") + ">" + esc(sname(k.staff)) + "</td><td>" +
          (k.hist.length ? k.hist[k.hist.length - 1].t : "–") + "</td></tr>"
        );
      }).join("");

    $("#log").innerHTML = logs.slice(0, 40).map(function (l) {
      return "<li>" + l.t + " · " + esc(l.x) + "</li>";
    }).join("");

    $("#clk").textContent = "Day clock " + now();

    var ahBtn = $("#afterHoursBtn");
    ahBtn.textContent = afterHours ? "Hours: After-hours" : "Hours: Open";
    ahBtn.setAttribute("aria-pressed", String(afterHours));
    ahBtn.classList.toggle("btn-afterhours", afterHours);

    $("#bef").classList.toggle("btn-primary", mode === "before");
    $("#aft").classList.toggle("btn-primary", mode === "after");

    $("#roster").innerHTML =
      "<tr><th>#</th><th>Staff</th><th>Team</th><th>Status</th><th>Open</th><th>Handled</th><th>Customers</th></tr>" +
      staff.map(function (s, i) {
        var l = load(s);
        var st = s.left
          ? ["Left company", "st-w"]
          : !s.online
          ? ["Offline", "st-o"]
          : l
          ? ["Busy", "st-b"]
          : ["Idle", "st-i"];
        return (
          '<tr data-d="' + s.dept + '"><td>' + (i + 1) + "</td><td>" + esc(s.name) + "</td><td>" +
          s.dept + '</td><td class="' + st[1] + '">' + st[0] + "</td><td>" + l + "</td><td>" +
          s.handled + "</td><td>" +
          esc(chats.filter(function (k) { return k.staff === s.id; }).map(function (k) { return k.name; }).join(", ") || "–") +
          "</td></tr>"
        );
      }).join("");

    $("#custs").innerHTML =
      "<tr><th>#</th><th>Customer</th><th>Phone</th><th>Team</th><th>Handled by</th><th>Status</th></tr>" +
      chats.map(function (k, i) {
        var st = k.step === "menu" ? "Choosing team" : k.staff ? "With staff" : "Waiting";
        return (
          "<tr><td>" + (i + 1) + "</td><td>" + esc(k.name) + "</td><td>" + k.phone + "</td><td>" +
          (k.dept || "–") + "</td><td>" + esc(sname(k.staff)) + "</td><td>" + st + "</td></tr>"
        );
      }).join("");

    var ph;
    if (mode === "before") {
      ph = chats.length
        ? chats.map(function (k) {
            var s = S(k.staff);
            return (
              "<div><b>+91 9" + (8100 + (k.staff || 0) * 77) + " 0" + (1000 + (k.staff || 0) * 13) +
              "</b><br><small>" + (s ? esc(s.name) + " from " + s.dept : "unknown sender") +
              " → Who is this?</small></div>"
            );
          }).join("")
        : "<div>Send a customer message to see this.</div>";
      ph = "<small>Each staff member's own number:</small>" + ph;
    } else {
      ph =
        "<div><b>Your Business</b><br><small>+91 90000 00000 · every reply, same contact</small></div>" +
        (chats.length ? "<div><small>Sales, Purchase, Accounts, Service, Support and Office all answer from here.</small></div>" : "");
    }
    $("#phone").innerHTML = ph;
  }

  $("#cust").innerHTML = custs.map(function (c) {
    return '<option value="' + c.phone + '">' + esc(c.name) + "</option>";
  }).join("");

  function csend(t) {
    t = t || $("#ctext").value.trim();
    if (!t) return;
    sel = $("#cust").value;
    customerMsg(sel, t);
    $("#ctext").value = "";
  }

  $("#csend").onclick = function () { csend(); };
  $("#ctext").onkeydown = function (e) { if (e.key === "Enter") csend(); };
  document.querySelectorAll("[data-q]").forEach(function (b) {
    b.onclick = function () { csend(b.dataset.q); };
  });

  $("#burst").onclick = function () {
    var fresh = custs.filter(function (c) {
      return !chats.some(function (k) { return k.phone === c.phone; });
    }).slice(0, 4);
    if (!fresh.length) {
      log("All demo customers are already chatting");
      render();
      return;
    }
    fresh.forEach(function (c, i) {
      var d = (chats.length + i * 2) % 6;
      customerMsg(c.phone, "Hi", true);
      customerMsg(c.phone, String(d + 1), true);
      customerMsg(c.phone, LINE[DEPTS[d]], true);
      sel = c.phone;
    });
    render();
  };

  $("#rsend").onclick = function () {
    var t = $("#rtext").value.trim();
    if (t) {
      staffReply(t);
      $("#rtext").value = "";
    }
  };
  $("#rtext").onkeydown = function (e) { if (e.key === "Enter") $("#rsend").click(); };

  $("#view").onchange = function (e) {
    view = e.target.value;
    render();
  };

  $("#search").oninput = function (e) {
    searchQuery = e.target.value;
    render();
  };

  $("#staff").onclick = function (e) {
    var b = e.target.closest("[data-t]");
    if (!b) return;
    var s = S(+b.dataset.t);
    if (!s || s.left) return;
    s.online = !s.online;
    log(s.name + (s.online ? " is online" : " went offline"));
    if (s.online) {
      retry();
    } else {
      reassignOffline(s);
    }
    render();
  };

  $("#list").onclick = function (e) {
    var b = e.target.closest("[data-c]");
    if (b) {
      sel = b.dataset.c;
      render();
    }
  };

  $("#leave").onclick = function () {
    var v = $("#leaver").value;
    if (v) leave(+v);
  };

  $("#bef").onclick = function () {
    mode = "before";
    render();
  };

  $("#aft").onclick = function () {
    mode = "after";
    render();
  };

  $("#afterHoursBtn").onclick = function () {
    afterHours = !afterHours;
    log(afterHours ? "After-hours mode enabled (office closed)" : "Office hours reopened");
    if (!afterHours) {
      retry();
    }
    render();
  };

  $("#resetBtn").onclick = function () {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Ignore storage errors
    }
    seedDemo();
    render();
  };

  if (location.hash === "#empty" || !loadState()) {
    seedDemo();
  }
  render();
})();


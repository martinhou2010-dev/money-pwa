// ===== 發票掃描畫面 =====
// scanInvoice() 會打開全螢幕相機，讀到發票後回傳 { left, right }（right 可能是 null）
// 使用者按取消則回傳 null
import { preloadDecoder, decodeVideoFrame, decodeImageFile } from "../services/qr-decoder.js";
import { isLeft, isRight } from "../services/einvoice.js";

const WAIT_RIGHT_MS = 1500; // 讀到左邊後，再等右邊 QR 多久（右邊只有額外品項，沒有也能記帳）

export function scanInvoice() {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "scanner";
    overlay.innerHTML = `
      <video playsinline muted autoplay></video>
      <div class="scan-guide">
        <div class="scan-box"><span>左</span></div>
        <div class="scan-box"><span>右</span></div>
      </div>
      <div class="scan-panel">
        <div class="scan-status" role="status">正在開啟相機…</div>
        <div class="scan-tip">將發票上的兩個 QR Code 對準框內，保持 15～20 公分、避免反光</div>
        <div class="scan-actions">
          <button type="button" class="btn" data-scan="cancel">取消</button>
          <label class="btn btn-primary">📷 拍照辨識<input type="file" accept="image/*" capture="environment" hidden></label>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    const video = overlay.querySelector("video");
    const statusEl = overlay.querySelector(".scan-status");
    const boxes = overlay.querySelectorAll(".scan-box");
    let stream = null;
    let stopped = false;
    let left = null;
    let right = null;
    let leftAt = 0;

    const setStatus = (text) => (statusEl.textContent = text);

    function finish(result) {
      if (stopped) return;
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
      document.removeEventListener("visibilitychange", onHide);
      overlay.remove();
      resolve(result);
    }

    function accept(codes) {
      for (const c of codes) {
        if (!left && isLeft(c.text)) {
          left = c;
          leftAt = performance.now();
          boxes[0].classList.add("ok");
          navigator.vibrate?.(60);
        } else if (!right && isRight(c.text)) {
          right = c;
          boxes[1].classList.add("ok");
        }
      }
      if (left && !right) setStatus("✓ 已讀到金額，正在讀取右側品項…");
      if (!left && right) setStatus("✓ 已讀到右側，請讓左側 QR Code 也入鏡");
    }

    function readyToFinish() {
      return left && (right || performance.now() - leftAt > WAIT_RIGHT_MS);
    }

    async function loop() {
      if (stopped) return;
      if (video.readyState >= 2 && video.videoWidth) {
        try {
          accept(await decodeVideoFrame(video));
          if (readyToFinish()) return finish({ left, right });
        } catch (err) {
          console.warn(err);
        }
      }
      setTimeout(loop, 100);
    }

    // 切到背景時關閉相機，省電也保護隱私
    const onHide = () => {
      if (document.hidden) finish(left ? { left, right } : null);
    };
    document.addEventListener("visibilitychange", onHide);

    overlay.querySelector("[data-scan=cancel]").addEventListener("click", () => finish(null));

    overlay.querySelector("input[type=file]").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      setStatus("辨識照片中…");
      try {
        accept(await decodeImageFile(file));
        if (left) return finish({ left, right });
        setStatus("照片裡找不到發票 QR Code，請靠近一點、對焦清楚、避免反光後再試一次");
      } catch (err) {
        setStatus(err.message);
      }
    });

    (async () => {
      try {
        await preloadDecoder();
      } catch (err) {
        setStatus(err.message);
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("這個瀏覽器無法開啟相機，請改用「拍照辨識」");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.srcObject = stream;
        await video.play();
        setStatus("對準發票 QR Code…");
        loop();
      } catch (err) {
        console.warn(err);
        setStatus(
          err.name === "NotAllowedError"
            ? "沒有相機權限。請到瀏覽器設定允許使用相機，或改用「拍照辨識」"
            : "無法開啟相機，請改用「拍照辨識」"
        );
      }
    })();
  });
}

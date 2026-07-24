// ==========================================
// 📡 3. ฟังก์ชันดึงคำทำนายรายภพเมื่อกดคลิก (เวอร์ชันปลดล็อก Log รายช่อง)
// ==========================================
async function loadPrediction(type, name, number) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    titleBox.innerText = `⏳ กำลังอ่านคัมภีร์เรื่อง: ${name} (เลข ${number})...`;
    textBox.innerHTML = `<span class="text-gray-400">กำลังดึงคำทำนายจากฐานข้อมูลคลาวด์...</span>`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        let resultText = "";

        if (type === 'house') {
            let { data, error } = await supabaseClient
                .from('house_predictions')
                .select('prediction_text')
                .eq('house_name', name)
                .eq('star_number', number)
                .maybeSingle();
            
            if (error) throw error; // โยนเออเร่อออกไปถ้าดึงไม่สำเร็จ
            
            resultText = data ? data.prediction_text : `⚠️ ยังไม่มีข้อมูลคำทำนายของ [ภพ ${name}] เมื่อตกเป็นเลขดาว [${number}] ในฐานข้อมูล สามารถเข้าไปกรอกเพิ่มในตาราง house_predictions ได้เลยครับ`;
        } else {
            let { data, error } = await supabaseClient
                .from('base_predictions')
                .select('prediction_text')
                .eq('base_number', number)
                .maybeSingle();
            
            if (error) throw error;
            
            resultText = data ? data.prediction_text : `⚠️ ยังไม่มีข้อมูลคำทำนายของ [ฐานกำลัง ${number}] ในฐานข้อมูล สามารถเข้าไปกรอกเพิ่มในตาราง base_predictions ได้เลยครับ`;
        }

        titleBox.innerHTML = `🔮 ผลวิเคราะห์ดวงเจาะลึก: ภพ ${name} (ดาวเลข ${number})`;
        textBox.innerHTML = resultText;

    } catch (err) {
        console.error("Prediction Fetch Error:", err);
        titleBox.innerHTML = `❌ เกิดข้อผิดพลาดในการดึงคำทำนาย`;
        textBox.innerHTML = `
            <div class="text-red-400 p-2 text-sm bg-red-500/10 rounded border border-red-500/20">
                <strong>Error Message:</strong> ${err.message || err}<br>
                <span class="text-xs text-gray-400 block mt-1">คำแนะนำ: ลองเช็กว่าพิมพ์ชื่อตาราง/ชื่อคอลลัมน์สะกดถูกไหม หรือได้ Run คำสั่งปิด RLS ตาราง house_predictions และ base_predictions แล้วหรือยังนะครับ</span>
            </div>
        `;
    }
}
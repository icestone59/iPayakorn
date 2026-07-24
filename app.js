// ==========================================
// 📡 5. 🔮 ฟังก์ชันถักทอคำทำนายมัดรวมเป็นเนื้อเรื่องเดียวกัน
// ==========================================
async function loadPrediction(type, name, number) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    titleBox.innerText = `⏳ กำลังร้อยเรียงเรื่องราวดวงชะตา...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        let connectedRow3House = "ไม่พบจุดเกาะ";
        let connectedBaseNumber = null;
        
        const row3Match = document.querySelector(`.star-cell[data-row="3"][data-star="${number}"]`);
        if (row3Match) {
            const targetCol = row3Match.getAttribute('data-col');
            connectedRow3House = row3Houses[targetCol];
            const baseCell = document.querySelector(`.base-cell[data-col="${targetCol}"]`);
            if (baseCell) {
                connectedBaseNumber = Number(baseCell.querySelector('.base-num').innerText);
            }
        }

        const fetchTasks = [];
        
        if (type === 'house') {
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', name).eq('star_number', number).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: { prediction_text: `โครงสร้างจุดพิกัดนี้เน้นส่งพลังไปที่ฐานกำลังโดยตรง` } }));
        }
        
        if (row3Match) {
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', connectedRow3House).eq('star_number', number).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: null }));
        }
        
        if (connectedBaseNumber) {
            fetchTasks.push(supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', connectedBaseNumber).maybeSingle());
        } else {
            fetchTasks.push(Promise.resolve({ data: null }));
        }

        const [resCurrent, resRow3, resBase] = await Promise.all(fetchTasks);

        // สกัดข้อความ (ถอดหัวข้อคำพยากรณ์ออกเพื่อความสมูทในการต่อประโยค)
        let textCurrent = resCurrent.data ? resCurrent.data.prediction_text : `ยังไม่มีข้อมูลในภพนี้`;
        let textRow3 = (resRow3 && resRow3.data) ? resRow3.data.prediction_text : `วิถีชีวิตดำเนินไปตามปกติ`;
        let textBase = (resBase && resBase.data) ? resBase.data.prediction_text : `มีกำลังหนุนดวงชะตาทั่วไป`;

        // ✂️ ทำความสะอาดข้อความ ลบพวกคำขึ้นต้น เช่น "🌟 ดาวเสาร์สถิตภพ...:" ออก เพื่อให้เนื้อความมันชนกันแล้วอ่านเป็นเรื่องเดียว
        textCurrent = textCurrent.replace(/^.*?:\s*/, '');
        textRow3 = textRow3.replace(/^.*?:\s*/, '');
        textBase = textBase.replace(/^.*?:\s*/, '');

        // 🪄 4. ร้อยเรียงเชื่อมโยงเป็นบทความเรื่องเดียวกันเป๊ะ
        titleBox.innerHTML = `🔮 คำพยากรณ์ชะตาชีวิต: สายสัมพันธ์ดาวเลข ${number}`;
        
        textBox.innerHTML = `
            <div class="p-4 bg-gradient-to-br from-purple-950/40 to-slate-950/40 rounded-xl border border-purple-500/20 shadow-inner">
                <p class="text-sm md:text-base text-gray-200 leading-relaxed font-normal text-justify indent-8">
                    สำหรับดวงชะตาของดาวเลข <strong class="text-amber-300 font-bold">${number}</strong> ที่สถิตอยู่ใน <strong class="text-amber-400 font-medium">ภพ${name}</strong> วิถีชีวิตและวาสนาพื้นฐานของคุณระบุไว้ว่า <span class="text-white">${textCurrent}</span> 
                    ซึ่งในเวลาต่อมา สายสัมพันธ์ของกระแสดวงดาวดวงนี้ได้วิ่งไปผูกเงื่อนปมส่งผลลัพธ์ปลายทางในชีวิตเข้าสู่ <strong class="text-purple-400 font-medium font-sans">ภพ${connectedRow3House}</strong> 
                    ทำให้ทิศทางเรื่องราวข้างต้นจะดำเนินไปและเกิดการแปรเปลี่ยนในบั้นปลายคือ <span class="text-gray-300">${textRow3}</span> 
                </p>
                
                <p class="text-sm md:text-base text-gray-200 leading-relaxed font-normal text-justify indent-8 mt-3 pt-3 border-t border-white/5">
                    โดยที่เรื่องราวดวงชะตาทั้งหมดนี้ จะถูกโอบอุ้ม แบกรับ และหนุนนำความสำเร็จไว้ด้วยอิทธิพลพลังแรงกล้าจาก <strong class="text-emerald-400 font-medium">ฐานกำลังเลข ${connectedBaseNumber || '?' }</strong> 
                    ซึ่งเป็นฐานที่คอยค้ำจุนและให้แง่คิดเคล็ดลับการดำเนินชีวิตของคุณ โดยมีพลังส่งผลเกื้อหนุนอยู่ว่า <span class="text-emerald-100/90">${textBase}</span> 
                    นี่คือภาพรวมภาพรวมเรื่องราวของดวงชะตาชีวิตในสายนี้อย่างสมบูรณ์ครับ
                </p>
            </div>
        `;

    } catch (err) {
        console.error("Stitching Engine Error:", err);
        titleBox.innerHTML = `❌ ระบบเชื่อมโยงคำทำนายขัดข้อง`;
        textBox.innerHTML = `<span class="text-red-400">Error: ${err.message || err}</span>`;
    }
}
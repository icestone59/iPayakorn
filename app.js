// ==========================================
// 🎯 3. ฟังก์ชันควบคุมการคลิกช่องดวงชะตา (อัปเดตส่งพิกัดคอลัมน์)
// ==========================================
function selectCell(type, name, number, colIndex) {
    handleHighlight(type, number, colIndex);
    loadPrediction(type, name, number, colIndex);
}

// ==========================================
// 🎨 4. ระบบสาดแสง Highlight ขาวจางใต้เลขฐาน 3 (คงเดิม)
// ==========================================
function handleHighlight(type, number, colIndex) {
    document.querySelectorAll('.fortune-cell').forEach(el => {
        el.classList.remove('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20', 'bg-white/20', 'border-white/50');
    });
    document.querySelectorAll('.base-label').forEach(el => el.classList.remove('text-white/80'));
    document.querySelectorAll('.base-num').forEach(el => {
        el.classList.remove('text-white');
        el.classList.add('text-amber-300'); 
    });

    if (type === 'house') {
        document.querySelectorAll(`.star-cell[data-star="${number}"]`).forEach(el => {
            el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20');
        });

        const row3Match = document.querySelector(`.star-cell[data-row="3"][data-star="${number}"]`);
        if (row3Match) {
            const targetCol = row3Match.getAttribute('data-col');
            const baseCell = document.querySelector(`.base-cell[data-col="${targetCol}"]`);
            if (baseCell) {
                baseCell.classList.add('bg-white/20', 'border-white/50');
                baseCell.querySelector('.base-label').classList.add('text-white/80');
                const baseNumEl = baseCell.querySelector('.base-num');
                baseNumEl.classList.remove('text-amber-300');
                baseNumEl.classList.add('text-white');
            }
        }
    } else {
        const baseCell = document.querySelector(`.base-cell[data-col="${colIndex}"]`);
        if (baseCell) {
            baseCell.classList.add('bg-white/20', 'border-white/50');
            baseCell.querySelector('.base-label').classList.add('text-white/80');
            const baseNumEl = baseCell.querySelector('.base-num');
            baseNumEl.classList.remove('text-amber-300');
            baseNumEl.classList.add('text-white');
        }
        document.querySelectorAll(`.star-cell[data-col="${colIndex}"]`).forEach(el => {
            el.classList.add('bg-white/10', 'border-white/40', 'ring-1', 'ring-white/20');
        });
    }
}

// ==========================================
// 📡 5. 🔮 ฟังก์ชันอ่านสายสัมพันธ์ดวงดาว มัดรวมเป็นเนื้อเรื่องยาวเพื่อลูกค้า
// ==========================================
async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    titleBox.innerText = `⏳ กำลังประมวลผลคำทำนายผังดวงชะตา...`;
    
    // คำนวณหาดาวหลักที่จะใช้อ่าน (ถ้าลูกค้าจิ้มฐานกำลัง ให้ไปดึงดาวแถว 3 ในคอลัมน์นั้นมาดำเนินเรื่อง)
    let targetStar = number;
    if (type === 'base') {
        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${colIndex}"]`);
        if (row3Cell) {
            targetStar = Number(row3Cell.getAttribute('data-star'));
        }
    }

    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        // 🔍 ใช้ JS สแกนหาตำแหน่งของดาวดวงนี้ในผังดวงจริงทันที เพื่อหาว่าอยู่ภพไหนบ้าง
        const cellR1 = document.querySelector(`.star-cell[data-row="1"][data-star="${targetStar}"]`);
        const cellR2 = document.querySelector(`.star-cell[data-row="2"][data-star="${targetStar}"]`);
        const cellR3 = document.querySelector(`.star-cell[data-row="3"][data-star="${targetStar}"]`);
        
        const houseR1 = cellR1 ? row1Houses[cellR1.getAttribute('data-col')] : '';
        const houseR2 = cellR2 ? row2Houses[cellR2.getAttribute('data-col')] : '';
        const houseR3 = cellR3 ? row3Houses[cellR3.getAttribute('data-col')] : '';
        
        let targetBaseNumber = null;
        if (cellR3) {
            const baseCell = document.querySelector(`.base-cell[data-col="${cellR3.getAttribute('data-col')}"]`);
            if (baseCell) targetBaseNumber = Number(baseCell.querySelector('.base-num').innerText);
        }

        // ดึงคำทำนายแยกส่วนมารวมกันเบื้องหลังพร้อมกันอย่างรวดเร็ว
        const fetchTasks = [
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR1).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR2).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR3).eq('star_number', targetStar).maybeSingle(),
            targetBaseNumber ? supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', targetBaseNumber).maybeSingle() : Promise.resolve({ data: null })
        ];

        const [resR1, resR2, resR3, resBase] = await Promise.all(fetchTasks);

        // สกัดข้อความดิบ
        let textR1 = resR1.data ? resR1.data.prediction_text : '';
        let textR2 = resR2.data ? resR2.data.prediction_text : '';
        let textR3 = resR3.data ? resR3.data.prediction_text : '';
        let textBase = resBase.data ? resBase.data.prediction_text : '';

        // ✂️ ทำความสะอาดข้อความ: ลบหัวข้อทางเทคนิคออก (เช่น "🌟 ดาวเสาร์ (7) สถิตภพ...:") ออกทั้งหมดเพื่อให้เนื้อความต่อกันสนิท
        textR1 = textR1.replace(/^.*?:\s*/, '');
        textR2 = textR2.replace(/^.*?:\s*/, '');
        textR3 = textR3.replace(/^.*?:\s*/, '');
        textBase = textBase.replace(/^.*?:\s*/, '');

        // 🪄 ถักทอร้อยเรียงให้เป็นเนื้อเรื่องเดียวกันยาวๆ โดยไม่มีการอธิบายที่มาที่ไปให้ลูกค้างง
        titleBox.innerHTML = `🔮 ผลวิเคราะห์คำพยากรณ์ดวงชะตาเจาะลึก`;
        
        textBox.innerHTML = `
            <div class="p-5 bg-gradient-to-br from-purple-950/30 to-slate-950/50 rounded-xl border border-purple-500/15 shadow-inner">
                <p class="text-sm md:text-base text-gray-200 leading-relaxed text-justify indent-8">
                    ในด้านอุปนิสัยและตัวตนพื้นฐานของคุณนั้น ชี้ชัดว่าเป็นคน${textR2} 
                    ในขณะเดียวกัน วิถีชีวิตในภาพรวมและการได้รับการสนับสนุนจากผู้หลักผู้ใหญ่นั้นระบุว่า${textR1} 
                    ซึ่งกระแสชะตาทั้งหมดนี้จะนำพาวิถีชีวิตของคุณไปสู่ทิศทางและผลลัพธ์ปลายทางที่ว่า${textR3}
                </p>
                
                <p class="text-sm md:text-base text-gray-200 leading-relaxed text-justify indent-8 mt-4 pt-4 border-t border-white/5">
                    โดยที่เรื่องราวจุดหักเหและวาสนาทั้งหมดในดวงชะตาสายนี้ จะได้รับการเกื้อหนุน โอบอุ้ม และผลักดันให้ประสบความสำเร็จด้วยพลังส่งเสริมที่ส่งผลว่า${textBase} 
                    ถือเป็นเกณฑ์ดวงชะตาที่มีความสอดคล้องกันอย่างสมบูรณ์ในการดำเนินชีวิตครับ
                </p>
            </div>
        `;

    } catch (err) {
        console.error("Stitching Engine Error:", err);
        titleBox.innerHTML = `❌ ระบบไม่สามารถรวมคำทำนายได้`;
        textBox.innerHTML = `<span class="text-red-400">Error: ${err.message || err}</span>`;
    }
}
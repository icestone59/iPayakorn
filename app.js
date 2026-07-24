// ==========================================
// 🔮 1. รายชื่อภพดวงชะตา (Global Scope เพื่อความโปร่งใส)
// ==========================================
const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

// ==========================================
// 🔮 2. ฟังก์ชันคำนวณดวงชะตาเลข 7 ตัว 4 ฐาน
// ==========================================
async function calculateHoroscope() {
    const solarDateEl = document.getElementById('solarDate');
    const birthTimeEl = document.getElementById('birthTime');
    
    if (!solarDateEl || !birthTimeEl) return;
    
    const dateInput = solarDateEl.value;
    const timeInput = birthTimeEl.value;

    if (dateInput.length < 10 || !timeInput) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน (เช่น 24/07/2569) และระบุเวลาเกิดครับ');
        return;
    }

    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || SUPABASE_URL.includes('ใส่ URL')) {
        alert('🚨 [ERROR] ไม่พบรหัสเชื่อมต่อฐานข้อมูล โปรดตรวจสอบไฟล์ config.js');
        return;
    }

    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    const predBox = document.getElementById('predictionBox');
    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวสถิติโหร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        let { data: calendarData, error: calendarErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', formattedISO)
            .maybeSingle();

        if (calendarErr) throw calendarErr;

        if (!calendarData) {
            if (predBox) predBox.innerHTML = `❌ ไม่พบข้อมูลของวันที่ ${dateInput} ในปฏิทิน 100 ปี`;
            return;
        }

        let thaiMonth = calendarData.thai_month_number;
        let thaiYear = calendarData.thai_year_number;

        const infoBox = document.getElementById('lunarInfoBox');
        if (infoBox) {
            infoBox.classList.remove('hidden');
            infoBox.innerHTML = `📅 ปฏิทิน 100 ปีไทย: "${calendarData.thai_lunar_text}"`;
        }

        let birthDate = new Date(yearCE, partsMonth - 1, partsDay);
        let dayOfWeek = birthDate.getDay(); 
        let thaiDay = dayOfWeek === 0 ? 1 : dayOfWeek + 1;

        const [hours, minutes] = timeInput.split(':').map(Number);
        if (hours < 6) {
            thaiDay = thaiDay - 1;
            if (thaiDay === 0) thaiDay = 7;
        }

        function generateRow(startNum) {
            let row = [];
            for (let i = 0; i < 7; i++) {
                let num = (startNum + i) % 7;
                row.push(num === 0 ? 7 : num);
            }
            return row;
        }

        let row1 = generateRow(thaiDay);    
        let row2 = generateRow(thaiMonth);  
        let row3 = generateRow(thaiYear);   
        let row4 = [];                      

        for (let i = 0; i < 7; i++) {
            row4.push(row1[i] + row2[i] + row3[i]);
        }

        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                    ${row1.map((n, i) => `
                        <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="1" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer">
                            <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row1Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                    `).join('')}
                </tr>
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                    ${row2.map((n, i) => `
                        <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="2" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer">
                            <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row2Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                    `).join('')}
                </tr>
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                    ${row3.map((n, i) => `
                        <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="3" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer">
                            <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row3Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                    `).join('')}
                </tr>
                <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                    <td class="p-3 text-xs md:text-sm text-amber-400 text-left font-bold font-sans">4. ฐานกำลัง</td>
                    ${row4.map((n, i) => `
                        <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-3 transition-all duration-200 cursor-pointer">
                            <div class="base-label text-[10px] md:text-xs text-amber-500/60 font-sans">กำลัง</div>
                            <div class="base-num text-lg md:text-2xl font-black text-amber-300">${n}</div>
                        </td>
                    `).join('')}
                </tr>
            `;
        }

        selectCell('house', 'อัตตะ', row1[0], 0);

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงดาวได้`);
    }
}

// ==========================================
// 🎯 3. ฟังก์ชันควบคุมการคลิกช่องดวงชะตา
// ==========================================
function selectCell(type, name, number, colIndex) {
    handleHighlight(type, number, colIndex);
    loadPrediction(type, name, number, colIndex);
}

// ==========================================
// 🎨 4. ระบบสาดแสง Highlight ขาวจางใต้เลขฐาน 3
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
// 📡 5. ฟังก์ชันมัดรวมคำทำนายเป็นเนื้อเรื่องยาวเพื่อลูกค้า
// ==========================================
async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    if (!titleBox || !textBox) return;
    titleBox.innerText = `⏳ กำลังประมวลผลคำทำนายผังดวงชะตา...`;
    
    let targetStar = number;
    if (type === 'base') {
        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${colIndex}"]`);
        if (row3Cell) {
            targetStar = Number(row3Cell.getAttribute('data-star'));
        }
    }

    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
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

        const fetchTasks = [
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR1).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR2).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR3).eq('star_number', targetStar).maybeSingle(),
            targetBaseNumber ? supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', targetBaseNumber).maybeSingle() : Promise.resolve({ data: null })
        ];

        const [resR1, resR2, resR3, resBase] = await Promise.all(fetchTasks);

        let textR1 = resR1.data ? resR1.data.prediction_text : 'ดำเนินไปด้วยความราบเรียบ';
        let textR2 = resR2.data ? resR2.data.prediction_text : 'มีความมั่นคงในตัวตน';
        let textR3 = resR3.data ? resR3.data.prediction_text : 'ส่งผลลัพธ์เป็นไปตามครรลองชีวิต';
        let textBase = resBase.data ? resBase.data.prediction_text : 'มีพลังกรรมดีคอยหนุนนำดวงชะตา';

        // ✂️ ทำความสะอาดข้อความ ลบคำขึ้นต้นรกๆ ออก
        textR1 = textR1.replace(/^.*?:\s*/, '');
        textR2 = textR2.replace(/^.*?:\s*/, '');
        textR3 = textR3.replace(/^.*?:\s*/, '');
        textBase = textBase.replace(/^.*?:\s*/, '');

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

// ==========================================
// 🚀 6. ระบบบังคับตรวจเช็กความพร้อมหน้าจอ (แก้ปัญหานิ่ง/ขีดไม่ขึ้น)
// ==========================================
function initializeApp() {
    // 1. ผูกระบบ Auto-Slash เติมขีดทับอัตโนมัติ
    const solarDateInput = document.getElementById('solarDate');
    if (solarDateInput) {
        solarDateInput.addEventListener('input', function (e) {
            let value = e.target.value.replace(/\D/g, ''); 
            let formatted = '';
            if (value.length > 0) {
                formatted = value.slice(0, 2);
                if (value.length > 2) {
                    formatted += '/' + value.slice(2, 4);
                    if (value.length > 4) {
                        formatted += '/' + value.slice(4, 8);
                    }
                }
            }
            e.target.value = formatted;
        });
    }

    // 2. ดักผูกปุ่มคำนวณ ป้องกันปัญหาปุ่มนิ่งกดไม่ไป
    const calcBtn = document.getElementById('calculateBtn') || 
                    document.getElementById('btnCalculate') || 
                    document.querySelector('button[onclick*="calculateHoroscope"]');
    if (calcBtn) {
        calcBtn.addEventListener('click', calculateHoroscope);
    }
}

// ผูกฟังก์ชันเข้ากับหน้าต่าง Windows เพื่อให้เรียกใช้ได้ทุกที่
window.calculateHoroscope = calculateHoroscope;
window.selectCell = selectCell;

// เรียกทำงานทันทีเมื่อหน้าเว็บโหลดเสร็จ
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    initializeApp();
}
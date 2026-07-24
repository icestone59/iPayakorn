// ==========================================
// 🪄 1. ระบบ Auto-Slash เติมเครื่องหมาย / อัตโนมัติ
// ==========================================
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

// ==========================================
// 🔮 2. ฟังก์ชันคำนวณดวงชะตาเลข 7 ตัว 4 ฐาน
// ==========================================
const row1Houses = ["อัตตะ", "หินะ", "ธนัง", "ปิตา", "มาตา", "โภคา", "มัชฌิมา"];
const row2Houses = ["ตนุ", "กดุมภะ", "สหัชชะ", "พันธุ", "ปุตตะ", "อริ", "ปัตตนิ"];
const row3Houses = ["มรณะ", "สุภะ", "กัมมะ", "ลาภะ", "พยายะ", "ทาสา", "ทาสี"];

async function calculateHoroscope() {
    const dateInput = document.getElementById('solarDate').value;
    const timeInput = document.getElementById('birthTime').value;

    if (dateInput.length < 10 || !timeInput) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. ให้ครบถ้วน และระบุเวลาเกิดครับ');
        return;
    }

    if (typeof SUPABASE_URL === 'undefined' || typeof SUPABASE_ANON_KEY === 'undefined' || SUPABASE_URL.includes('ใส่ URL')) {
        alert('🚨 [ERROR] ไม่พบรหัสเชื่อมต่อฐานข้อมูล โปรดตรวจสอบไฟล์ config.js');
        return;
    }

    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    document.getElementById('predictionBox').innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวสถิติโหร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        let { data: calendarData, error: calendarErr } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', formattedISO)
            .maybeSingle();

        if (calendarErr) throw calendarErr;

        if (!calendarData) {
            document.getElementById('predictionBox').innerHTML = `❌ ไม่พบข้อมูลของวันที่ ${dateInput} ในปฏิทิน 100 ปี`;
            return;
        }

        let thaiMonth = calendarData.thai_month_number;
        let thaiYear = calendarData.thai_year_number;

        const infoBox = document.getElementById('lunarInfoBox');
        infoBox.classList.remove('hidden');
        infoBox.innerHTML = `📅 ปฏิทิน 100 ปีไทย: "${calendarData.thai_lunar_text}"`;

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

        // เรนเดอร์ตารางพร้อมฝัง Data Attributes สำหรับทำระบบ Highlight
        const tableBody = document.getElementById('fortuneTable');
        tableBody.innerHTML = `
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                ${row1.map((n, i) => `
                    <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row1Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                ${row2.map((n, i) => `
                    <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row2Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="transition">
                <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                ${row3.map((n, i) => `
                    <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" class="fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10">
                        <div class="text-[10px] md:text-xs text-gray-400 font-sans">${row3Houses[i]}</div>
                        <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                    </td>
                `).join('')}
            </tr>
            <tr class="bg-amber-500/5 border-t-2 border-amber-500/30">
                <td class="p-3 text-xs md:text-sm text-amber-400 text-left font-bold font-sans">4. ฐานกำลัง</td>
                ${row4.map((n, i) => `
                    <td onclick="selectCell('base', 'ฐานกำลัง', ${n}, ${i})" data-col="${i}" class="fortune-cell base-cell cell-btn p-3">
                        <div class="text-[10px] md:text-xs text-amber-500/60 font-sans">กำลัง</div>
                        <div class="text-lg md:text-2xl font-black text-amber-300">${n}</div>
                    </td>
                `).join('')}
            </tr>
        `;

        // โหลดค่าเริ่มต้นที่ภพ อัตตะ ช่องแรก
        selectCell('house', 'อัตตะ', row1[0], 0);

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงดาวได้`);
    }
}

// ==========================================
// 🎯 3. ฟังก์ชันควบคุมการคลิก (เรียกคำทำนาย + สั่ง Highlight)
// ==========================================
function selectCell(type, name, number, colIndex) {
    handleHighlight(type, number, colIndex);
    loadPrediction(type, name, number);
}

// ==========================================
// 🎨 4. ระบบสาดแสง Highlight อัจฉริยะโยงฐานที่ 4
// ==========================================
function handleHighlight(type, number, colIndex) {
    // ล้างสีไฮไลต์เก่าออกให้หมดก่อน
    document.querySelectorAll('.fortune-cell').forEach(el => {
        el.classList.remove('bg-amber-400/20', 'border-amber-400', 'ring-2', 'ring-amber-400/50', 'bg-amber-400', 'text-[#0b071e]');
    });

    if (type === 'house') {
        // กรณีคลิกตัวดาว (แถว 1-3): หาคอลัมน์ทั้งหมดที่มีเลขดาวนี้อยู่
        const targetColumns = new Set();
        
        document.querySelectorAll(`.star-cell[data-star="${number}"]`).forEach(el => {
            // สาดแสงสีทองใส่ดาวดวงที่เหมือนกันทั้งหมด
            el.classList.add('bg-amber-400/20', 'border-amber-400', 'ring-2', 'ring-amber-400/50');
            targetColumns.add(el.getAttribute('data-col'));
        });

        // วิ่งดิ่งลงไปไฮไลต์ฐานกำลัง (แถว 4) ของคอลัมน์เหล่านั้น
        targetColumns.forEach(colIdx => {
            const baseCell = document.querySelector(`.base-cell[data-col="${colIdx}"]`);
            if (baseCell) {
                baseCell.classList.add('bg-amber-400', 'text-[#0b071e]');
            }
        });
    } else {
        // กรณีคลิกที่ฐานกำลัง (แถว 4): ไฮไลต์ตัวเองเป็นสีทองทึบ
        const baseCell = document.querySelector(`.base-cell[data-col="${colIndex}"]`);
        if (baseCell) {
            baseCell.classList.add('bg-amber-400', 'text-[#0b071e]');
        }
        // ไฮไลต์ดาว 3 ดวงข้างบนในคอลัมน์เดียวกันที่เป็นตัวสร้างฐานนี้ขึ้นมา
        document.querySelectorAll(`.star-cell[data-col="${colIndex}"]`).forEach(el => {
            el.classList.add('bg-amber-400/20', 'border-amber-400', 'ring-2', 'ring-amber-400/50');
        });
    }
}

// ==========================================
// 📡 5. ฟังก์ชันดึงคำทำนายรายภพจาก Supabase
// ==========================================
async function loadPrediction(type, name, number) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    titleBox.innerText = `⏳ กำลังเปิดคัมภีร์เรื่อง: ${name} (เลข ${number})...`;
    textBox.innerHTML = `<span class="text-gray-400">กำลังดึงคำทำนายจากฐานข้อมูล...</span>`;
    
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
            
            if (error) throw error;
            resultText = data ? data.prediction_text : `<span class="text-amber-500">⚠️ ยังไม่มีข้อมูลคำทำนายของ [ภพ ${name}] เมื่อตกเป็น [เลข ${number}] ในฐานข้อมูลครับ (รอโหรมาเติมข้อมูล)</span>`;
        } else {
            let { data, error } = await supabaseClient
                .from('base_predictions')
                .select('prediction_text')
                .eq('base_number', number)
                .maybeSingle();
            
            if (error) throw error;
            resultText = data ? data.prediction_text : `<span class="text-amber-500">⚠️ ยังไม่มีข้อมูลคำทำนายของ [ฐานกำลัง ${number}] ในฐานข้อมูลครับ (รอโหรมาเติมข้อมูล)</span>`;
        }

        titleBox.innerHTML = `🔮 ผลวิเคราะห์ดวงเจาะลึก: ภพ ${name} (ดาวเลข ${number})`;
        textBox.innerHTML = resultText;

    } catch (err) {
        console.error("Prediction Fetch Error:", err);
        titleBox.innerHTML = `❌ เกิดข้อผิดพลาดในการดึงคำทำนาย`;
        textBox.innerHTML = `<span class="text-red-400">Error: ${err.message || err}</span>`;
    }
}
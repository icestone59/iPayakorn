// ==========================================
// 🔮 transit-engine.js 
// ระบบคำนวณและประมวลผลดวงจร (Combo UI) สำหรับ iPayakorn
// ==========================================

async function calculateTransitHoroscope() {
    const solarDateEl = document.getElementById('solarDate');
    const birthTimeEl = document.getElementById('birthTime');
    const transitDateEl = document.getElementById('transitDate'); 
    const predBox = document.getElementById('predictionBox');
    
    if (!solarDateEl || !birthTimeEl) {
        alert('🚨 ระบบไม่สามารถระบุช่องกรอกข้อมูลในหน้าเว็บได้');
        return;
    }
    
    const dateInput = solarDateEl.value; // วันเกิด "25/05/2520"
    const timeInput = birthTimeEl.value;
    
    // ตั้งค่าวันจรเริ่มต้น: ถ้าไม่มีการกรอก ให้ใช้วันปัจจุบันระบบอัตโนมัติ (ปี พ.ศ.)
    let transitDateInput = transitDateEl ? transitDateEl.value : "";
    if (!transitDateInput) {
        const today = new Date();
        const d = String(today.getDate()).padStart(2, '0');
        const m = String(today.getMonth() + 1).padStart(2, '0');
        const y = today.getFullYear() + 543;
        transitDateInput = `${d}/${m}/${y}`;
        if (transitDateEl) transitDateEl.value = transitDateInput;
    }

    if (dateInput.length < 10 || !timeInput || !timeInput.includes(':')) {
        alert('กรุณากรอก วัน/เดือน/ปี พ.ศ. เกิด ให้ครบถ้วน (เช่น 25/05/2520) และระบุเวลาเกิดครับ');
        return;
    }

    // --- [1] จัดการแปลงวันที่ดวงเกิด (พ.ศ. -> ค.ศ. YYYY-MM-DD) ---
    const [partsDay, partsMonth, partsYear] = dateInput.split('/').map(Number);
    const yearCE = partsYear - 543;
    const formattedISO = `${yearCE}-${String(partsMonth).padStart(2, '0')}-${String(partsDay).padStart(2, '0')}`;
    
    if (predBox) predBox.innerHTML = `⏳ ระบบกำลังคำนวณผังดวงดาวสถิติโหร...`;
    
    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // ดึงข้อมูลปฏิทินของดวงเกิด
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

        // --- [2] จัดการแปลงวันที่ดวงจร (พ.ศ. -> ค.ศ. YYYY-MM-DD) ---
        const [tDay, tMonth, tYear] = transitDateInput.split('/').map(Number);
        const tYearCE = tYear - 543;
        const transISO = `${tYearCE}-${String(tMonth).padStart(2, '0')}-${String(tDay).padStart(2, '0')}`;

        // ดึงข้อมูลปฏิทินของดวงจร
        let { data: transitCalData } = await supabaseClient
            .from('thai_calendar_lookup')
            .select('*')
            .eq('solar_date', transISO)
            .maybeSingle();

        if (!transitCalData) {
            alert(`⚠️ ไม่พบข้อมูลปฏิทินของวันจรที่ระบุ (${transitDateInput})`);
            return;
        }

        // สกัดตัวเลขฐานดวงเกิดและดวงจร (จากรูปแบบคลีนที่ไม่มีวงเล็บปน)
        let thaiMonth = Number(calendarData.thai_month_number);
        let thaiYear = Number(calendarData.thai_year_number);
        let transMonthNum = Number(transitCalData.thai_month_number);
        let transYearNum = Number(transitCalData.thai_year_number);

        // คำนวณอายุย่างปัจจุบันของดวงเกิด
        const currentYearTH = 2569; // ดึงค่าปีจรจริงตามเงื่อนไขของระบบ
        const currentAgeYang = (currentYearTH - partsYear) + 1;

        // คำนวณวันขึ้นกระดานหลักดวงเกิด
        let baseDayOfWeek = new Date(yearCE, partsMonth - 1, partsDay).getDay(); 
        let thaiDay = baseDayOfWeek === 0 ? 1 : baseDayOfWeek + 1;
        const [bHours] = timeInput.split(':').map(Number);
        if (bHours < 6) {
            thaiDay = thaiDay - 1 === 0 ? 7 : thaiDay - 1;
        }

        // คำนวณวันขึ้นกระดานหลักดวงจร
        let transDayOfWeek = new Date(tYearCE, tMonth - 1, tDay).getDay();
        let thaiTransDay = transDayOfWeek === 0 ? 1 : transDayOfWeek + 1;
        // กฎการเปลี่ยนวันช่วงเช้ามืดของวันจร
        const now = new Date();
        if (now.getHours() < 6 && transitDateInput === `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth()+1).padStart(2, '0')}/${now.getFullYear()+543}`) {
            thaiTransDay = thaiTransDay - 1 === 0 ? 7 : thaiTransDay - 1;
        }

        // ฟังก์ชันเจเนอเรตแถวตัวเลขแบบวนลูป 1-7
        function generateRow(startNum) {
            let row = [];
            for (let i = 0; i < 7; i++) {
                let num = (startNum + i) % 7;
                row.push(num === 0 ? 7 : num);
            }
            return row;
        }

        // รันแถวเลข 7 ตัวฝั่งดวงเกิด
        let row1 = generateRow(thaiDay);    
        let row2 = generateRow(thaiMonth);  
        let row3 = generateRow(thaiYear);   
        let row4 = [];                      
        for (let i = 0; i < 7; i++) row4.push(row1[i] + row2[i] + row3[i]);

        // รันแถวเลข 7 ตัวฝั่งดวงจร (Transit)
        let row1Trans = generateRow(thaiTransDay);
        let row2Trans = generateRow(transMonthNum);
        let row3Trans = generateRow(transYearNum);

        // แสดงผลลัพธ์ในแถบสีทองด้านบน
        let currentDayNameStr = thaiDayNames[new Date(tYearCE, tMonth - 1, tDay).getDay()];
        let birthDateObj = new Date(yearCE, partsMonth - 1, partsDay);
        if (bHours < 6) birthDateObj.setDate(birthDateObj.getDate() - 1);
        let birthDayNameStr = thaiDayNames[birthDateObj.getDay()];
        
        const infoBox = document.getElementById('lunarInfoBox');
        if (infoBox) {
            infoBox.classList.remove('hidden');
            infoBox.innerHTML = `
                <div class="flex items-center gap-2">
                    <span>📅</span>
                    <span><strong>วันเกิดจันทรคติ:</strong> ${birthDayNameStr} ${calendarData.thai_lunar_text || ""} | <strong>อายุย่าง:</strong> ${currentAgeYang} ปี</span>
                </div>
                <div class="flex items-center gap-2 border-t border-amber-500/20 pt-1.5 mt-1.5">
                    <span>⚡</span>
                    <span><strong>วันจรที่เช็ก (Transit):</strong> ${currentDayNameStr} ${transitCalData.thai_lunar_text || ""}</span>
                </div>
            `;
        }

        // คำนวณพิกัดแนวนอนและแนวดิ่ง (ตำแหน่งชี้เป้า 🎯 และ ➡️)
        let remainderHorizontal = (currentAgeYang - 1) % 21;
        let horizontalRow = Math.floor(remainderHorizontal / 7) + 1;
        let horizontalCol = remainderHorizontal % 7;

        let targetAgeVertical = currentAgeYang;
        let totalCycleMax = 0;
        for(let i=0; i<7; i++) totalCycleMax += row4[i];
        targetAgeVertical = ((targetAgeVertical - 1) % totalCycleMax) + 1;

        let accumulatedAge = 0;
        let verticalCol = 0;
        let verticalRow = 1;
        for (let col = 0; col < 7; col++) {
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + row1[col])) { verticalCol = col; verticalRow = 1; break; }
            accumulatedAge += row1[col];
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + row2[col])) { verticalCol = col; verticalRow = 2; break; }
            accumulatedAge += row2[col];
            if (targetAgeVertical > accumulatedAge && targetAgeVertical <= (accumulatedAge + row3[col])) { verticalCol = col; verticalRow = 3; break; }
            accumulatedAge += row3[col];
        }

        // --- [3] เรนเดอร์ตาราง Combo UI: ดาวเกิดอยู่กลาง ผังดาวจรอยูู่มุมซ้ายบน ---
        const tableBody = document.getElementById('fortuneTable');
        if (tableBody) {
            tableBody.innerHTML = `
                <!-- 1. แถววัน -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">1. แถววัน</td>
                    ${row1.map((n, i) => {
                        const hasArrow = (horizontalRow === 1 && horizontalCol === i);
                        const hasTarget = (verticalRow === 1 && verticalCol === i);
                        const transitStar = row1Trans[i]; // ดึงค่าดาวจรแถว 1
                        const textClass = getHouseTextColor(row1Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row1Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="1" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <!-- มุมซ้ายบน: ติดป้ายสัญลักษณ์ตัวเลขดวงจร -->
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transitStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row1Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 2. แถวเดือน -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">2. แถวเดือน</td>
                    ${row2.map((n, i) => {
                        const hasArrow = (horizontalRow === 2 && horizontalCol === i);
                        const hasTarget = (verticalRow === 2 && verticalCol === i);
                        const transitStar = row2Trans[i]; // ดึงค่าดาวจรแถว 2
                        const textClass = getHouseTextColor(row2Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row2Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="2" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transitStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row2Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 3. แถวปี -->
                <tr class="transition">
                    <td class="p-3 text-xs md:text-sm text-gray-400 text-left font-medium font-sans">3. แถวปี</td>
                    ${row3.map((n, i) => {
                        const hasArrow = (horizontalRow === 3 && horizontalCol === i);
                        const hasTarget = (verticalRow === 3 && verticalCol === i);
                        const transitStar = row3Trans[i]; // ดึงค่าดาวจรแถว 3
                        const textClass = getHouseTextColor(row3Houses[i]);
                        return `
                        <td onclick="selectCell('house', '${row3Houses[i]}', ${n}, ${i})" data-star="${n}" data-col="${i}" data-row="3" 
                            class="relative fortune-cell star-cell cell-btn p-3 bg-purple-950/20 rounded-md border border-purple-900/10 cursor-pointer ${hasTarget ? 'bg-indigo-950/40 ring-1 ring-indigo-500/30' : ''}">
                            <div class="absolute top-1 left-1.5 text-[10px] font-bold text-amber-400/90 select-none">
                                <sub>จร</sub>${transitStar}
                            </div>
                            <div class="absolute top-1 right-1 flex gap-0.5 items-center text-[9px] select-none z-10">
                                ${hasTarget ? '<span class="text-indigo-400">🎯</span>' : ''}
                                ${hasArrow ? '<span class="text-amber-400">➡️</span>' : ''}
                            </div>
                            <div class="text-[10px] md:text-xs font-sans mt-2 ${textClass}">${row3Houses[i]}</div>
                            <div class="text-lg md:text-2xl font-black text-white">${n}</div>
                        </td>
                        `;
                    }).join('')}
                </tr>

                <!-- 4. ฐานกำลัง -->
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

        // เซ็ตตัวแปรแอคทีฟเริ่มต้นส่งคำทำนายไปเรนเดอร์หลังโหลดเสร็จ
        activeHouseName = row2Houses[verticalCol];
        activeStarNum = row2[verticalCol];
        selectCell('house', activeHouseName, activeStarNum, verticalCol);

    } catch (err) {
        console.error(err);
        alert(`🚨 [ERROR] ไม่สามารถคำนวณผังดวงจรและเชื่อมโยงข้อมูลได้`);
    }
}

// ผูกฟังก์ชันเข้ากับ Global scope เพื่อให้ HTML เรียกปุ่มใช้งานได้
window.calculateTransitHoroscope = calculateTransitHoroscope;
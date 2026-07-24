// ==========================================
// 📡 5. 🔮 ฟังก์ชันถักทอ 4 ฐาน (เวอร์ชันแก้ไข: 11 คือ 11 ไม่โยงมั่วซั่ว)
// ==========================================
async function loadPrediction(type, name, number, colIndex) {
    const titleBox = document.getElementById('predictionTitle');
    const textBox = document.getElementById('predictionBox');
    
    if (!titleBox || !textBox) return;
    titleBox.innerText = `⏳ กำลังคำนวณโยงใยคู่กำลังดาวสะท้อนสองทาง...`;
    
    let targetStar = number;
    if (type === 'base') {
        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${colIndex}"]`);
        if (row3Cell) targetStar = Number(row3Cell.getAttribute('data-star'));
    }

    try {
        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        
        // --- 🔵 1. พิกัดของสายดาวหลักที่คลิก ---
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

        // --- 🔴 2. 🪄 ระบบค้นหาดาวสะท้อนกลับสองทาง (ปรับปรุงใหม่!) ---
        // เช็กจาก Object mapping ตรงๆ ถ้าค่าเป็น undefined (เช่น เลข 11, 13, 14) mirroredStar จะเป็น undefined ทันที ไม่มีการเดาสุ่ม
        let mirroredStar = powerToStar[targetBaseNumber]; 
        
        // ทางกลับ: ค้นหาว่ามีดาวดวงอื่นดวงไหนในผังดวงที่ฐาน 4 ของมันดันเป็นกำลังแท้ของดาวเรา (เช่น กด 4 หากำลังคือ 17)
        if (!mirroredStar) {
            const currentStarPower = standardPowers[targetStar]; // เช่น กดดาว 4 ได้เลข 17
            
            // ค้นหาเฉพาะกรณีที่ดาวที่เรากด มีกำลังแท้อยู่ในระบบ 1-7 เท่านั้น (ป้องกันพวกฐานกำลังพิเศษมาปน)
            if (currentStarPower) {
                const allBaseCells = document.querySelectorAll('.base-cell');
                allBaseCells.forEach(cell => {
                    const baseNum = Number(cell.querySelector('.base-num').innerText);
                    if (baseNum === currentStarPower) {
                        const col = cell.getAttribute('data-col');
                        const row3Cell = document.querySelector(`.star-cell[data-row="3"][data-col="${col}"]`);
                        if (row3Cell) {
                            mirroredStar = Number(row3Cell.getAttribute('data-star')); // ดึงดาว 6 กลับมาแปลร่วม
                        }
                    }
                });
            }
        }

        let textMirroredSummary = "";
        const fetchTasks = [
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR1).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR2).eq('star_number', targetStar).maybeSingle(),
            supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseR3).eq('star_number', targetStar).maybeSingle(),
            targetBaseNumber ? supabaseClient.from('base_predictions').select('prediction_text').eq('base_number', targetBaseNumber).maybeSingle() : Promise.resolve({ data: null })
        ];

        // จะดึงสายสะท้อนเงามาดัดแปลงเฉพาะกรณีที่เป็น "ดาว 1-7 ตัวอื่น" ที่ไม่ใช่ตัวมันเองเท่านั้น
        if (mirroredStar && mirroredStar !== targetStar) {
            const cellM1 = document.querySelector(`.star-cell[data-row="1"][data-star="${mirroredStar}"]`);
            const cellM2 = document.querySelector(`.star-cell[data-row="2"][data-star="${mirroredStar}"]`);
            const cellM3 = document.querySelector(`.star-cell[data-row="3"][data-star="${mirroredStar}"]`);
            
            const houseM1 = cellM1 ? row1Houses[cellM1.getAttribute('data-col')] : '';
            const houseM2 = cellM2 ? row2Houses[cellM2.getAttribute('data-col')] : '';
            const houseM3 = cellM3 ? row3Houses[cellM3.getAttribute('data-col')] : '';

            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM1).eq('star_number', mirroredStar).maybeSingle());
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM2).eq('star_number', mirroredStar).maybeSingle());
            fetchTasks.push(supabaseClient.from('house_predictions').select('prediction_text').eq('house_name', houseM3).eq('star_number', mirroredStar).maybeSingle());
        }

        const responses = await Promise.all(fetchTasks);

        let textR1 = responses[0].data ? responses[0].data.prediction_text : 'ดำเนินไปด้วยความราบเรียบ';
        let textR2 = responses[1].data ? responses[1].data.prediction_text : 'มีความมั่นคงในตัวตน';
        let textR3 = responses[2].data ? responses[2].data.prediction_text : 'ส่งผลลัพธ์เป็นไปตามครรลองชีวิต';
        let textBase = responses[3].data ? responses[3].data.prediction_text : 'มีพลังกรรมดีคอยหนุนนำดวงชะตา';

        textR1 = textR1.replace(/^.*?:\s*/, '');
        textR2 = textR2.replace(/^.*?:\s*/, '');
        textR3 = textR3.replace(/^.*?:\s*/, '');
        textBase = textBase.replace(/^.*?:\s*/, '');

        if (mirroredStar && mirroredStar !== targetStar && responses.length > 4) {
            let textM1 = responses[4].data ? responses[4].data.prediction_text : '';
            let textM2 = responses[5].data ? responses[5].data.prediction_text : '';
            let textM3 = responses[6].data ? responses[6].data.prediction_text : '';

            textM1 = textM1.replace(/^.*?:\s*/, '');
            textM2 = textM2.replace(/^.*?:\s*/, '');
            textM3 = textM3.replace(/^.*?:\s*/, '');

            const mirroredStarName = starNames[mirroredStar];
            textMirroredSummary = `ขณะเดียวกัน ชะตาชีวิตสายนี้ยังเกิดเกณฑ์สัมพันธ์แบบสะท้อนเงาเหนี่ยวนำร่วมกับพลังวาสนาของกลุ่มดาว<strong class="text-purple-400">${mirroredStarName} (เลข ${mirroredStar})</strong> ส่งผลให้เกณฑ์ชีวิตมีจุดพลิกผันพลิกฟื้นเชื่อมโยงไปถึงเรื่องราวที่ว่าคุณจะเป็นคน${textM2} อีกทั้งแนวโน้มภารกิจรอบตัวระบุชัดเจนว่า${textM1} และส่งผลให้เป้าหมายบั้นปลายในชีวิตสายสัมพันธ์นี้จะสำเร็จลงตามเกณฑ์พยากรณ์ที่ว่า${textM3} เป็นแรงขับเคลื่อนร่วมกัน`;
        }

        const mainStarName = starNames[targetStar] || `ดาวเลข ${targetStar}`;
        titleBox.innerHTML = `🔮 ผลวิเคราะห์คำพยากรณ์ชะตาชีวิต 4 ฐานสัมพันธ์ประสานกำลังดาว`;
        
        textBox.innerHTML = `
            <div class="p-6 bg-gradient-to-br from-purple-950/40 to-slate-950/60 rounded-xl border border-purple-500/20 shadow-xl backdrop-blur-md">
                <p class="text-sm md:text-base text-gray-200 leading-relaxed text-justify indent-8">
                    เกณฑ์ดวงชะตาโดยรวมในสายดาวหลัก<strong class="text-amber-300 font-bold">${mainStarName} (เลข ${targetStar})</strong> ชี้ชัดว่าในด้านอุปนิสัยและรากฐานตัวตนที่แท้จริงของคุณนั้น เป็นคน${textR2} 
                    ในขณะเดียวกัน วิถีชีวิตรวมถึงการได้รับการสนับสนุนอุ้มชูจากคนรอบข้างและผู้หลักผู้ใหญ่นั้นระบุว่า${textR1} 
                    ซึ่งกระแสแรงเหวี่ยงของชะตาชีวิตทั้งหมดในจุดนี้ จะนำพาความเป็นไปของคุณให้ขับเคลื่อนและส่งผลลัพธ์ปลายทางในชีวิตที่เด่นชัดว่า${textR3}
                </p>
                
                <p class="text-sm md:text-base text-gray-200 leading-relaxed text-justify indent-8 mt-4 pt-4 border-t border-white/5">
                    นอกจากนี้ วาสนาความสำเร็จและความมั่นคงในสายสัมพันธ์ดวงนี้ ยังได้รับการโอบอุ้ม แบกรับ และหนุนนำด้วยอิทธิพลแรงกล้าจากพลังของ<strong class="text-emerald-400 font-medium">ฐานกำลังเลข ${targetBaseNumber || '?' }</strong> ซึ่งคอยส่งผลส่งเสริมอยู่ว่า${textBase} 
                    ${textMirroredSummary} ถือเป็นเกณฑ์ผังดวงชะตาขั้นสูงที่มีกระแสโยงใยคู่กำลังดาวสะท้อนค้ำจุนกันสองทางได้อย่างสมบูรณ์แบบเพื่อความเจริญรุ่งเรืองครับ
                </p>
            </div>
        `;

    } catch (err) {
        console.error("Stitching Engine Error:", err);
        titleBox.innerHTML = `❌ ระบบไม่สามารถรวมคำทำนายได้`;
        textBox.innerHTML = `<span class="text-red-400">Error: ${err.message || err}</span>`;
    }
}
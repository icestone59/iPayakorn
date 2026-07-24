// api/predict.js (โค้ดหลังบ้านสำหรับคุยกับ ChatGPT)
export default async function handler(req, res) {
    // ป้องกันคนยิงเล่น ยอมรับเฉพาะการกดส่งข้อมูลแบบ POST เท่านั้น
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { houseName, starNumber, baseNumber } = req.body;
    
    // ดึงรหัสกุญแจความลับจากระบบของ Vercel (ไม่มีใครเห็นรหัสนี้จากหน้าเว็บ)
    const apiKey = process.env.OPENAI_API_KEY; 

    if (!apiKey) {
        return res.status(500).json({ error: '🚨 ยังไม่ได้ตั้งค่ารหัส OPENAI_API_KEY บน Vercel' });
    }

    // 🧠 เขียน Prompt สั่งหุ่นยนต์ ChatGPT ให้สวมบทบาทหมอดูผู้เชี่ยวชาญ
    const prompt = `คุณคือโหราจารย์ผู้เชี่ยวชาญศาสตร์เลข 7 ตัว 4 ฐาน 
จงทำนายดวงชะตาเจาะลึกในภพ "${houseName}" ที่ตกเลขดาว "${starNumber}" โดยมีฐานกำลังรองรับข้างล่างคือเลข "ฐานกำลัง ${baseNumber}" 
จงวิเคราะห์ความหมาย ความเชื่อมโยงของดาวและภพนี้ให้ออกมาเป็นคำทำนายภาษาไทยที่นุ่มลึก สละสลวย น่าเชื่อถือ ให้คำแนะนำและแนวทางแก้ไขอย่างผู้ทรงความรู้ (ความยาวประมาณ 3-4 บรรทัด)`;

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini', // ใช้โมเดลเวอร์ชันประหยัดและฉลาดหลักแหลม
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7
            })
        });

        const data = await response.json();
        
        if (data.choices && data.choices[0]) {
            const aiPrediction = data.choices[0].message.content;
            return res.status(200).json({ prediction: aiPrediction });
        } else {
            return res.status(500).json({ error: 'AI ตอบกลับมาผิดพลาด', details: data });
        }

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
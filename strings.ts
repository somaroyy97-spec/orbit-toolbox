import { lang, title } from "./language";
import { tools } from "./registry";
// Only translate Orbit-authored labels. Never send document or form data to a translator.
const rows = `Cloud sync|ক্লাউড সিঙ্ক|क्लाउड सिंक
Enable cloud sync|ক্লাউড সিঙ্ক চালু করুন|क्लाउड सिंक चालू करें
Automatically sync favorites, order, shortcuts, language and theme. Files and expenses stay on this device. Anyone with your code can read, change or delete these settings.|পছন্দ, ক্রম, শর্টকাট, ভাষা ও থিম স্বয়ংক্রিয়ভাবে মিলিয়ে রাখুন। ফাইল ও খরচ ডিভাইসে থাকে। কোড থাকলে যে কেউ এই সেটিংস পড়তে, বদলাতে বা মুছতে পারে।|पसंदीदा, क्रम, शॉर्टकट, भाषा और थीम अपने आप सिंक करें। फ़ाइलें और खर्च डिवाइस पर रहते हैं। कोड वाला कोई भी व्यक्ति ये सेटिंग्स देख, बदल या मिटा सकता है।
Connect this device|ডিভাইসটি যুক্ত করুন|यह डिवाइस जोड़ें
Copy sync code|সিঙ্ক কোড কপি করুন|सिंक कोड कॉपी करें
Disconnect|সংযোগ বিচ্ছিন্ন করুন|कनेक्शन हटाएँ
Delete cloud copy|ক্লাউড কপি মুছুন|क्लाउड कॉपी मिटाएँ
Sync now|এখনই সিঙ্ক করুন|अभी सिंक करें
Manual backup|ম্যানুয়াল ব্যাকআপ|मैन्युअल बैकअप
Save a copy to a cloud-synced folder, then load it on another device. Includes layout, language, favorites and shortcuts only. Import replaces these preferences and reloads Orbit.|সিঙ্ক করা ফোল্ডারে কপি রেখে অন্য ডিভাইসে খুলুন। এতে শুধু বিন্যাস, ভাষা, পছন্দ ও শর্টকাট থাকে। আমদানি করলে এগুলি বদলে Orbit আবার খুলবে।|सिंक किए गए फ़ोल्डर में प्रति रखकर दूसरे डिवाइस पर खोलें। इसमें केवल लेआउट, भाषा, पसंदीदा और शॉर्टकट हैं। आयात करने पर ये बदलेंगे और Orbit फिर खुलेगा।
Arrange tools & shortcuts|টুল ও শর্টকাট সাজান|टूल और शॉर्टकट व्यवस्थित करें
Drag a card within a category, or move it here. Assign Alt + 1 through Alt + 9 to your most-used tools.|বিভাগের মধ্যে কার্ড টেনে বা এখানে সরান। পছন্দের টুলের জন্য Alt + 1 থেকে Alt + 9 বাছুন।|श्रेणी के भीतर कार्ड खींचें या यहाँ हटाएँ-बढ़ाएँ। पसंदीदा टूल के लिए Alt + 1 से Alt + 9 चुनें।
No shortcut|শর্টকাট নেই|कोई शॉर्टकट नहीं
Reset order|আগের ক্রম ফেরান|क्रम रीसेट करें
Send anonymous launch and error counts|চালু হওয়া ও ত্রুটির সংখ্যা নাম ছাড়া পাঠান|बिना नाम के लॉन्च और त्रुटि की गिनती भेजें
Alarms and expenses stay on this device. Private mode pauses sync and queued work and stops activity history and diagnostics.|অ্যালার্ম ও খরচ এই ডিভাইসে থাকে। ব্যক্তিগত মোডে সিঙ্ক ও সারির কাজ থামে এবং ইতিহাস ও ত্রুটির তথ্য জমা হয় না।|अलार्म और खर्च इसी डिवाइस पर रहते हैं। निजी मोड में सिंक और कतार रुकती है और इतिहास व निदान दर्ज नहीं होते।
Applies to navigation, tool names and common controls. Some instructions remain in English.|নেভিগেশন, টুলের নাম ও সাধারণ নিয়ন্ত্রণের ভাষা বদলায়। কিছু নির্দেশ ইংরেজিতে থাকে।|नेविगेशन, टूल के नाम और सामान्य नियंत्रण की भाषा बदलती है। कुछ निर्देश अंग्रेज़ी में रहते हैं।
Pause after current file|বর্তমান ফাইলের পর থামুন|मौजूदा फ़ाइल के बाद रोकें
Resume queue|আবার চালান|कतार फिर शुरू करें
Batch files stay in this browser until removed. Leave Orbit open to process in the background. After reopening, unfinished files restart automatically.|না মুছলে ফাইল এই ব্রাউজারেই থাকে। কাজ চলতে Orbit খোলা রাখুন। আবার খুললে অসমাপ্ত ফাইল শুরু থেকে চলবে।|फ़ाइलें हटाने तक इसी ब्राउज़र में रहती हैं। काम चलते रहने के लिए Orbit खुला रखें। दोबारा खोलने पर अधूरी फ़ाइलों का काम फिर शुरू होगा।
PDFs or images · up to 50 MB per batch|PDF বা ছবি · প্রতি ধাপে ৫০ MB পর্যন্ত|PDF या फ़ोटो · प्रति बैच 50 MB तक
Rotate 90°|৯০° ঘোরান|90° घुमाएँ
Watermark|জলছাপ|वॉटरमार्क
Number PDF pages|PDF পৃষ্ঠায় নম্বর দিন|PDF में पृष्ठ संख्या लगाएँ
Image format|ছবির ফরম্যাট|चित्र प्रारूप
Max width|সর্বোচ্চ প্রস্থ|अधिकतम चौड़ाई
Save workflow|কাজের ধাপ রাখুন|कार्यक्रम सहेजें
Reset workflow|ধাপ রিসেট করুন|कार्यक्रम रीसेट करें
Watermark text and filenames are excluded from saved settings.|জলছাপের লেখা ও ফাইলের নাম সেটিংসে থাকে না।|वॉटरमार्क का टेक्स्ट और फ़ाइल के नाम सेटिंग्स में नहीं रखे जाते।
Private mode is on.|ব্যক্তিগত মোড চালু আছে।|निजी मोड चालू है।
Exports from the last seven days. File contents are never saved here.|গত সাত দিনের রপ্তানি। ফাইলের বিষয়বস্তু এখানে রাখা হয় না।|पिछले सात दिनों के निर्यात। फ़ाइल की सामग्री यहाँ नहीं रखी जाती।
Your recent exports will appear here.|সাম্প্রতিক রপ্তানি এখানে দেখাবে।|हाल के निर्यात यहाँ दिखेंगे।
Clear recent tools and exports|সাম্প্রতিক টুল ও রপ্তানির ইতিহাস মুছুন|हाल के टूल और निर्यात का इतिहास मिटाएँ
Find your tools|টুল খুঁজুন|अपने टूल खोजें
Press Ctrl + K or ⌘ + K to search. Star a tool to keep it in Favorites. Drag cards within a category to reorder them.|খুঁজতে Ctrl + K বা ⌘ + K চাপুন। তারকা দিয়ে পছন্দে রাখুন। বিভাগে কার্ড টেনে ক্রম বদলান।|खोजने के लिए Ctrl + K या ⌘ + K दबाएँ। तारे से पसंदीदा में जोड़ें। श्रेणी में कार्ड खींचकर क्रम बदलें।
Keep working on a file|একই ফাইলে পরের কাজ করুন|उसी फ़ाइल पर काम जारी रखें
Drop a PDF or photo on the dashboard. Use Continue with after processing to send a single output to the next tool.|ড্যাশবোর্ডে PDF বা ছবি ছাড়ুন। একটি ফল পরের টুলে দিতে Continue with বাছুন।|डैशबोर्ड पर PDF या फ़ोटो छोड़ें। एक परिणाम अगले टूल में भेजने के लिए Continue with चुनें।
Batch work|একসাথে একাধিক ফাইল|एक साथ कई फ़ाइलें
Choose Queue to save files on this device. Orbit processes one at a time while open. Reopen Orbit to restart unfinished work. Remove saved files when finished.|ফাইল রাখতে সারি বাছুন। Orbit খোলা থাকলে একবারে একটি ফাইল চলে। আবার খুললে অসম্পূর্ণ কাজ শুরু হয়। কাজ শেষে ফাইল মুছুন।|फ़ाइल सहेजने के लिए कतार चुनें। Orbit खुला रहने पर एक-एक फ़ाइल चलती है। फिर खोलने पर अधूरा काम शुरू होता है। काम के बाद फ़ाइलें हटाएँ।
Make it yours|নিজের মতো সাজান|अपनी पसंद से सजाएँ
Customize the accent, language and shortcuts. Private mode stops recent activity and diagnostics, and pauses saved jobs.|রং, ভাষা ও শর্টকাট বদলান। ব্যক্তিগত মোডে ইতিহাস, ত্রুটির তথ্য ও সারির কাজ থেমে যায়।|रंग, भाषा और शॉर्टकट बदलें। निजी मोड में इतिहास, निदान और सहेजे गए काम रुकते हैं।
What’s new|নতুন কী আছে|नया क्या है
What's new|নতুন কী আছে|नया क्या है
All tool guides|সব টুলের নির্দেশিকা|सभी टूल की गाइड
Privacy|গোপনীয়তা|गोपनीयता
Terms|শর্তাবলি|शर्तें
Take Orbit on the go|সঙ্গে রাখুন Orbit|Orbit को साथ रखें
Install Orbit for one-tap access and offline tools.|এক চাপে খুলতে ও অফলাইনে কাজ করতে Orbit ইনস্টল করুন।|एक टैप में खोलने और ऑफलाइन टूल के लिए Orbit इंस्टॉल करें।
Install app|অ্যাপ ইনস্টল করুন|ऐप इंस्टॉल करें
Not now|এখন নয়|अभी नहीं
All|সব|सभी
Organize|সাজান|व्यवस्थित करें
Optimize|আকার কমান|अनुकूलित करें
Edit|সম্পাদনা|संपादन
Create|তৈরি করুন|बनाएँ
Modify|বদলান|बदलें
Reading|পড়া|पढ़ें
Security|সুরক্ষা|सुरक्षा
No favorites yet|এখনও পছন্দের টুল নেই|अभी कोई पसंदीदा नहीं
Star a tool to keep it here.|টুলে তারকা দিয়ে এখানে রাখুন।|यहाँ रखने के लिए टूल पर तारा दबाएँ।
No tools found|কোনো টুল মেলেনি|कोई टूल नहीं मिला
Try a shorter search or browse all categories.|ছোট শব্দে খুঁজুন বা সব বিভাগ দেখুন।|छोटे शब्द से खोजें या सभी श्रेणियाँ देखें।
Browse all tools|সব টুল দেখুন|सभी टूल देखें
Builds a flattened PDF/A-2b candidate with sRGB output intent and XMP metadata. Text, forms and annotations become pixels. Check conformance with an independent validator before archiving.|sRGB ও XMP সহ সমতল PDF/A-2b তৈরি করার চেষ্টা করে। লেখা, ফর্ম ও মন্তব্য ছবিতে পরিণত হয়। সংরক্ষণের আগে আলাদা যাচাইকরণ টুল দিয়ে পরীক্ষা করুন।|sRGB और XMP सहित समतल PDF/A-2b बनाने का प्रयास करता है। टेक्स्ट, फ़ॉर्म और टिप्पणियाँ चित्र बन जाते हैं। संग्रह से पहले दूसरे सत्यापन टूल से जाँचें।
Uses the browser’s on-device Summarizer when available. Otherwise ranks sentences by word frequency.|ব্রাউজারের স্থানীয় Summarizer থাকলে সেটি ব্যবহার করে। না থাকলে শব্দের পুনরাবৃত্তি দেখে বাক্য বেছে নেয়।|उपलब्ध होने पर ब्राउज़र का स्थानीय Summarizer उपयोग होता है। अन्यथा शब्दों की आवृत्ति से वाक्य चुने जाते हैं।
Text mode extracts Latin text. For older file types or layout, choose LibreOffice. It downloads 78 MB on demand, can take several minutes and requires sufficient memory. Fonts and spacing can change.|টেক্সট মোডে লাতিন অক্ষর নেওয়া হয়। পুরোনো ফাইল বা পুরো বিন্যাসের জন্য LibreOffice বাছুন। ৭৮ MB ডাউনলোড, পর্যাপ্ত মেমরি ও কয়েক মিনিট লাগতে পারে। ফন্ট বা ফাঁক বদলাতে পারে।|टेक्स्ट मोड लैटिन लिपि निकालता है। पुराने प्रारूप या लेआउट के लिए LibreOffice चुनें। 78 MB डाउनलोड, पर्याप्त मेमोरी और कुछ मिनट लग सकते हैं। फ़ॉन्ट और दूरी बदल सकते हैं।
Requires the browser Translator API and a supported language pair. PDF mode overlays translated lines on white rectangles. For complex layouts or rotated text, select plain text. Language models may download on first use.|ব্রাউজারের Translator API ও সমর্থিত ভাষা জোড়া প্রয়োজন। PDF মোডে সাদা অংশে অনুবাদ বসে। জটিল বিন্যাসে সাধারণ লেখা বাছুন। প্রথমবার মডেল ডাউনলোড হতে পারে।|ब्राउज़र Translator API और समर्थित भाषा जोड़ी चाहिए। PDF में सफेद आयत पर अनुवाद दिखता है। जटिल या घूमे हुए पन्नों के लिए सादा टेक्स्ट चुनें। पहली बार मॉडल डाउनलोड हो सकता है।
Open a URL, then choose its tab when prompted for a screenshot. Only the visible area is captured. You can also paste HTML instead.|URL খুলে স্ক্রিনশটের জন্য সেই ট্যাব বাছুন। শুধু দৃশ্যমান অংশ ধরা হবে। চাইলে HTML পেস্ট করুন।|URL खोलें और स्क्रीनशॉट के लिए वह टैब चुनें। केवल दिखने वाला भाग लिया जाएगा। या HTML पेस्ट करें।
Open a URL and use Print → Save as PDF in that tab for the complete page. Or paste HTML below for a local PDF.|পুরো পৃষ্ঠার জন্য URL খুলে সেই ট্যাবে Print → Save as PDF বাছুন। অথবা নিচে HTML পেস্ট করুন।|पूरा पृष्ठ सहेजने के लिए URL खोलकर उसी टैब में Print → Save as PDF चुनें। या नीचे HTML पेस्ट करें।
One slide per line. Move on the right to advance or left to go back. Detects motion, including background movement. Video stays local.|প্রতি লাইনে একটি স্লাইড। পরেরটিতে যেতে ডানে ও আগেরটিতে যেতে বাঁ দিকে নড়ুন। পটভূমির নড়াচড়াও ধরা পড়তে পারে। ভিডিও ডিভাইসে থাকে।|हर पंक्ति में एक स्लाइड। आगे के लिए दाईं तरफ और पीछे के लिए बाईं तरफ हिलें। पृष्ठभूमि की हलचल भी दर्ज हो सकती है। वीडियो डिवाइस पर रहता है।
MP4 and MP3 only. The host must allow browser downloads. Use files you own or can lawfully download.|শুধু MP4 ও MP3। হোস্টকে ব্রাউজার থেকে ডাউনলোড করতে দিতে হবে। নিজের বা অনুমোদিত ফাইল ব্যবহার করুন।|केवल MP4 और MP3। होस्ट को ब्राउज़र डाउनलोड की अनुमति देनी होगी। अपनी या अनुमति प्राप्त फ़ाइलें चुनें।
Local conversion downloads a media engine on first use. Choose a file you own, up to 50 MB.|প্রথমবার ডিভাইসে মিডিয়া ইঞ্জিন ডাউনলোড হয়। নিজের ফাইল বাছুন, সর্বোচ্চ ৫০ MB।|पहली बार मीडिया इंजन डाउनलोड होता है। अपनी फ़ाइल चुनें, अधिकतम 50 MB।
Local English OCR. The output contains a flattened page image and a searchable text layer.|ডিভাইসেই ইংরেজি OCR চলে। ফলে পৃষ্ঠার ছবি ও খোঁজা যায় এমন লেখার স্তর থাকে।|अंग्रेज़ी OCR डिवाइस पर चलता है। परिणाम में पृष्ठ का चित्र और खोजने योग्य टेक्स्ट रहता है।
Live transfer · both tabs must stay open. PeerJS coordinates the connection. Peers can see network addresses. Share the invitation privately and confirm the pairing code before sending. Max 15 MB.|দুটি ট্যাব খোলা রাখুন। PeerJS সংযোগ তৈরি করে। উভয় পক্ষ নেটওয়ার্ক ঠিকানা দেখতে পারে। আমন্ত্রণ ব্যক্তিগতভাবে পাঠান এবং কোড মিলিয়ে নিন। সর্বোচ্চ ১৫ MB।|दोनों टैब खुले रखें। PeerJS कनेक्शन बनाता है। दोनों पक्ष नेटवर्क पते देख सकते हैं। निजी रूप से आमंत्रण साझा करें और कोड मिलाएँ। अधिकतम 15 MB।
Keep Orbit open and the device awake for timely alerts. Browser sound and background limits apply.|সময়মতো সংকেত পেতে Orbit খোলা ও ডিভাইস চালু রাখুন। ব্রাউজার শব্দ বা পটভূমির কাজ সীমিত করতে পারে।|समय पर सूचना के लिए Orbit खुला और डिवाइस सक्रिय रखें। ब्राउज़र ध्वनि या पृष्ठभूमि में काम सीमित कर सकता है।
For selectable text. Tables and headings are inferred from spacing. Complex layouts may need editing. Use OCR first for scans.|নির্বাচনযোগ্য লেখার জন্য। ফাঁক থেকে টেবিল ও শিরোনাম অনুমান করা হয়। জটিল বিন্যাসে সম্পাদনা লাগতে পারে। স্ক্যানে আগে OCR চালান।|चयन योग्य टेक्स्ट के लिए। तालिकाओं और शीर्षकों का अनुमान दूरी से लगाया जाता है। जटिल लेआउट में संपादन लग सकता है। स्कैन के लिए पहले OCR चलाएँ।
Find official download options for your own posts. Orbit cannot extract streams from a post. Only use content you have permission to save.|নিজের পোস্টের জন্য অফিসিয়াল ডাউনলোডের উপায় দেখুন। Orbit পোস্ট থেকে স্ট্রিম বের করে না। শুধু অনুমতি আছে এমন কন্টেন্ট সংরক্ষণ করুন।|अपनी पोस्ट के आधिकारिक डाउनलोड विकल्प देखें। Orbit पोस्ट से स्ट्रीम नहीं निकालता। केवल अनुमति वाली सामग्री सहेजें।
Drag rectangles over faces. Check every region before sharing. Blur is cosmetic and does not guarantee anonymity.|মুখের উপর আয়তক্ষেত্র টানুন। শেয়ার করার আগে সব অংশ দেখুন। ঝাপসা করলেও পরিচয় সম্পূর্ণ গোপন নাও থাকতে পারে।|चेहरों पर आयत खींचें। साझा करने से पहले सभी भाग जाँचें। धुंधला करने से पहचान छिपने की गारंटी नहीं है।
Drag opaque rectangles over sensitive content. Export rebuilds every page from visible pixels only. Verify the downloaded copy.|গোপন তথ্যের উপর অস্বচ্ছ আয়তক্ষেত্র টানুন। শুধু দৃশ্যমান পিক্সেল দিয়ে পৃষ্ঠা তৈরি হয়। ডাউনলোডের পর কপি যাচাই করুন।|संवेदनशील सामग्री पर अपारदर्शी आयत खींचें। हर पृष्ठ केवल दिखने वाले पिक्सेल से बनता है। डाउनलोड की गई प्रति जाँचें।
Drag a rectangle on each page or set margins for the entire file. Cropping hides content. Use Redact for permanent removal.|প্রতি পৃষ্ঠায় আয়তক্ষেত্র টানুন বা পুরো নথির মার্জিন ঠিক করুন। কাটলে অংশটি লুকিয়ে থাকে। স্থায়ীভাবে মুছতে Redact ব্যবহার করুন।|हर पृष्ठ पर आयत खींचें या पूरे दस्तावेज़ का हाशिया तय करें। काटने से सामग्री केवल छिपती है। स्थायी रूप से हटाने के लिए Redact का उपयोग करें।
Download sorted copies in a ZIP. Originals stay untouched. Duplicate files are flagged and kept.|সাজানো কপিগুলো ZIP হিসেবে ডাউনলোড করুন। মূল ফাইল বদলাবে না। একাধিক কপি চিহ্নিত করে রাখা হয়।|व्यवस्थित प्रतियाँ ZIP में डाउनलोड करें। मूल फ़ाइलें नहीं बदलतीं। डुप्लिकेट चिह्नित करके रखे जाते हैं।
Coordinates are in points from the lower left. Add fields one at a time. Existing AcroForm controls are detected automatically.|নিচের বাঁ দিক থেকে পয়েন্টে অবস্থান মাপা হয়। একবারে একটি ঘর যোগ করুন। আগের AcroForm ঘর নিজে থেকেই শনাক্ত হবে।|स्थान नीचे बाएँ कोने से पॉइंट में मापा जाता है। एक बार में एक फ़ील्ड जोड़ें। मौजूदा AcroForm फ़ील्ड अपने आप पहचाने जाते हैं।
Click to place text, draw a stroke, or drag a box for shapes and images. Each mark uses the settings at the time it is drawn.|লেখা বসাতে ক্লিক করুন, রেখা আঁকুন বা ছবি ও আকৃতির জন্য বাক্স টানুন। প্রতিটি চিহ্নে তখনকার সেটিং ব্যবহার হবে।|टेक्स्ट के लिए क्लिक करें, रेखा खींचें या आकृति और चित्र के लिए बॉक्स बनाएँ। हर निशान उस समय की सेटिंग का उपयोग करता है।
Click a background color in the preview. All matching pixels become transparent.|প্রিভিউতে পটভূমির রঙে চাপুন। একই রঙের সব পিক্সেল স্বচ্ছ হয়ে যাবে।|पूर्वावलोकन में पृष्ठभूमि का रंग चुनें। उससे मेल खाने वाले सभी पिक्सेल पारदर्शी हो जाएँगे।
Checks one HTTPS site every minute while open. Any HTTP response counts as reachable, including error pages. Browser restrictions can block a check.|খোলা থাকলে প্রতি মিনিটে একটি HTTPS সাইট পরীক্ষা করে। ত্রুটির পৃষ্ঠাসহ যেকোনো HTTP উত্তর পেলেই সংযোগ আছে বলা হয়। ব্রাউজার পরীক্ষা আটকাতে পারে।|खुले रहने पर हर मिनट एक HTTPS साइट जाँचता है। त्रुटि पृष्ठ सहित किसी भी HTTP उत्तर को पहुँच योग्य माना जाता है। ब्राउज़र जाँच रोक सकता है।
Add PDFs in order. Page numbers refer to the combined sequence. Omit pages to remove them, repeat to duplicate, or use 5-1 to reverse.|ক্রম অনুযায়ী PDF যোগ করুন। পৃষ্ঠা নম্বর সব নথি মিলিয়ে গণনা করা হয়। পৃষ্ঠা বাদ দিতে নম্বরটি লিখবেন না, নকল করতে আবার লিখুন, আর উল্টো ক্রমে সাজাতে 5-1 লিখুন।|PDF क्रम से जोड़ें। पृष्ठ संख्याएँ मिले हुए दस्तावेज़ की हैं। हटाने के लिए संख्या छोड़ें, दोहराने के लिए फिर लिखें या उलटने के लिए 5-1 लिखें।
Add city|শহর যোগ করুন|शहर जोड़ें
Add expense|খরচ যোগ করুন|खर्च जोड़ें
Add field|ঘর যোগ করুন|फ़ील्ड जोड़ें
Add files · up to 50 MB total|ফাইল যোগ করুন · মোট ৫০ MB পর্যন্ত|फ़ाइलें जोड़ें · कुल 50 MB तक
Select file · up to 50 MB|ফাইল বাছুন · ৫০ MB পর্যন্ত|फ़ाइल चुनें · 50 MB तक
Choose files · 50 MB total|ফাইল বাছুন · মোট ৫০ MB|फ़ाइलें चुनें · कुल 50 MB
Add two or more PDFs. Use the arrows to change their order.|দুটি বা তার বেশি PDF যোগ করুন। তীর দিয়ে ক্রম বদলান।|दो या अधिक PDF जोड़ें। तीर से उनका क्रम बदलें।
Add two versions. Page differences are shown below the side-by-side view.|দুটি সংস্করণ যোগ করুন। পাশাপাশি দেখার নিচে পার্থক্য দেখানো হবে।|दो संस्करण जोड़ें। दोनों पन्नों के नीचे अंतर दिखेंगे।
Amount in ₹|টাকার পরিমাণ ₹|राशि ₹
Auto|স্বয়ংক্রিয়|स्वचालित
Auto-crop light pages on a dark surface|গাঢ় পটভূমিতে হালকা পৃষ্ঠা নিজে থেকে কাটুন|गहरे रंग की सतह पर हल्के पन्ने अपने आप काटें
Background|পটভূমি|पृष्ठभूमि
Base price|মূল দাম|मूल कीमत
Bit rate|বিট রেট|बिट दर
Blur radius (px)|ঝাপসা করার ব্যাসার্ধ (px)|धुंधलेपन की त्रिज्या (px)
Bottom caption|নিচের লেখা|नीचे का कैप्शन
Bottom center|নিচে মাঝে|नीचे बीच में
Bottom left|নিচে বাঁ দিকে|नीचे बाएँ
Bottom right|নিচে ডান দিকে|नीचे दाएँ
Brightness %|উজ্জ্বলতা %|चमक %
Calculate|হিসাব করুন|गणना करें
Calculation|হিসাব|गणना
Capture page|ছবি তুলুন|पृष्ठ की फ़ोटो लें
Center|মাঝে|बीच में
Checkbox|টিক ঘর|चेकबॉक्स
Choices separated by commas|কমা দিয়ে বিকল্প আলাদা করুন|विकल्प अल्पविराम से अलग करें
City|শহর|शहर
City or time zone|শহর বা সময় অঞ্চল|शहर या समय क्षेत्र
Clockwise rotation|ঘড়ির কাঁটার দিকে ঘোরান|घड़ी की दिशा में घुमाएँ
Color|রং|रंग
Color selection|রং বাছুন|रंग चुनें
Compare keywords|মূল শব্দ তুলনা করুন|मुख्य शब्दों की तुलना करें
Compare pages|পৃষ্ঠা তুলনা করুন|पन्नों की तुलना करें
Compound interest|চক্রবৃদ্ধি সুদ|चक्रवृद्धि ब्याज
Confirm password|পাসওয়ার্ড নিশ্চিত করুন|पासवर्ड की पुष्टि करें
Contrast %|বৈপরীত্য %|कंट्रास्ट %
Conversion mode|রূপান্তরের ধরন|रूपांतरण मोड
Convert|রূপান্তর করুন|बदलें
Convert to PDF|PDF তৈরি করুন|PDF बनाएँ
Copy|কপি করুন|कॉपी करें
Create PDF|PDF তৈরি করুন|PDF बनाएँ
Create image|ছবি তৈরি করুন|चित्र बनाएँ
Current password|বর্তমান পাসওয়ার্ড|वर्तमान पासवर्ड
Degrees clockwise|ডান দিকে কত ডিগ্রি|घड़ी की दिशा में डिग्री
Detect faces|মুখ খুঁজুন|चेहरे पहचानें
Direct HTTPS file link|সরাসরি HTTPS ফাইল লিংক|सीधा HTTPS फ़ाइल लिंक
Discount|ছাড়|छूट
Download PDF|PDF ডাউনলোড করুন|PDF डाउनलोड करें
Download file|ফাইল ডাউনলোড করুন|फ़ाइल डाउनलोड करें
Drag to select the area to keep.|যে অংশ রাখবেন তা টেনে বাছুন।|रखने वाला हिस्सा खींचकर चुनें।
Drop files here or paste from the clipboard|এখানে ফাইল ছাড়ুন বা ক্লিপবোর্ড থেকে পেস্ট করুন|यहाँ फ़ाइल छोड़ें या क्लिपबोर्ड से पेस्ट करें
Ellipse|উপবৃত্ত|दीर्घवृत्त
Embedded photos|নথির ভেতরের ছবি|दस्तावेज़ में लगी फ़ोटो
Expense|খরচ|खर्च
Export|রপ্তানি করুন|निर्यात करें
Export PDF|PDF রপ্তানি করুন|PDF निर्यात करें
Export archival copy|সংরক্ষণের কপি তৈরি করুন|संग्रह के लिए प्रति बनाएँ
Export image|ছবি রপ্তানি করুন|चित्र निर्यात करें
Find download options|ডাউনলোডের উপায় দেখুন|डाउनलोड के विकल्प देखें
Find passages|অনুচ্ছেদ খুঁজুন|अनुच्छेद खोजें
First number|প্রথম নম্বর|पहला अंक
Fit image|ছবির মাপ অনুযায়ী|चित्र के आकार अनुसार
Flip|উল্টান|पलटें
Font|ফন্ট|फ़ॉन्ट
Format|ফরম্যাট|प्रारूप
Freehand|হাতে আঁকুন|हाथ से बनाएँ
Generate password|পাসওয়ার্ড তৈরি করুন|पासवर्ड बनाएँ
Get forecast|পূর্বাভাস দেখুন|पूर्वानुमान देखें
Grayscale|ধূসর|धूसर
Grayscale %|ধূসর %|धूसर %
Height|উচ্চতা|ऊँचाई
Height (px)|উচ্চতা (px)|ऊँचाई (px)
High contrast|বেশি বৈপরীত্য|अधिक कंट्रास्ट
History|ইতিহাস|इतिहास
Horizontal|অনুভূমিক|क्षैतिज
Hours|ঘণ্টা|घंटे
Image|ছবি|चित्र
Image to place|যে ছবি বসাবেন|लगाने वाला चित्र
Internet required.|ইন্টারনেট প্রয়োজন।|इंटरनेट आवश्यक है।
JPEG quality %|JPEG গুণমান %|JPEG गुणवत्ता %
Job description|চাকরির বিবরণ|नौकरी का विवरण
Keep proportions|অনুপাত বজায় রাখুন|अनुपात बनाए रखें
Label|নাম|लेबल
Landscape|আড়াআড়ি|आड़ा
Length|দৈর্ঘ্য|लंबाई
List|তালিকা|सूची
Loan EMI|ঋণের কিস্তি|ऋण की किस्त
Local time|স্থানীয় সময়|स्थानीय समय
Look up video|ভিডিও খুঁজুন|वीडियो खोजें
Lossless · preserve text|গুণমান অপরিবর্তিত · লেখা রাখুন|गुणवत्ता बनाए रखें · टेक्स्ट सुरक्षित
Margin (pt)|মার্জিন (pt)|हाशिया (pt)
Maximum height|সর্বোচ্চ উচ্চতা|अधिकतम ऊँचाई
Minutes|মিনিট|मिनट
Mode|ধরন|मोड
New field name|নতুন ঘরের নাম|नए फ़ील्ड का नाम
New password · at least 8 characters|নতুন পাসওয়ার্ড · অন্তত ৮টি অক্ষর|नया पासवर्ड · कम से कम 8 अक्षर
None|কিছুই নয়|कोई नहीं
One output per comma-separated group · blank for single pages|কমা দিয়ে আলাদা প্রতি অংশে একটি ফাইল · একক পৃষ্ঠার জন্য ফাঁকা রাখুন|हर समूह को अल्पविराम से अलग करें · एकल पन्नों के लिए खाली छोड़ें
Opacity %|অস্বচ্ছতা %|अपारदर्शिता %
Open webpage ↗|ওয়েবপেজ খুলুন ↗|वेबपेज खोलें ↗
Optional logo instead of text|লেখার বদলে লোগো (ঐচ্ছিক)|टेक्स्ट के बदले लोगो (वैकल्पिक)
Or paste an article|অথবা নিবন্ধ পেস্ট করুন|या लेख पेस्ट करें
Or paste text|অথবা লেখা পেস্ট করুন|या टेक्स्ट पेस्ट करें
Organize & download|সাজিয়ে ডাউনলোড করুন|व्यवस्थित करके डाउनलोड करें
Orientation|অভিমুখ|दिशा
Original|আসল|मूल
Output|ফলাফল|परिणाम
Page|পৃষ্ঠা|पृष्ठ
Page images|পৃষ্ঠার ছবি|पन्नों की तस्वीरें
Page numbers or ranges · blank for all|পৃষ্ঠা নম্বর বা সীমা · সব পৃষ্ঠার জন্য ফাঁকা রাখুন|पृष्ठ संख्या या सीमा · सभी के लिए खाली छोड़ें
Page size|পৃষ্ঠার মাপ|पृष्ठ का आकार
Pages per file · blank for all|প্রতি ফাইলের পৃষ্ঠা · সবগুলির জন্য ফাঁকা রাখুন|प्रति फ़ाइल पन्ने · सभी के लिए खाली छोड़ें
Percentage change|শতাংশ পরিবর্তন|प्रतिशत बदलाव
Plain text|সাধারণ লেখা|सादा टेक्स्ट
Portrait|লম্বালম্বি|खड़ा
Position|অবস্থান|स्थान
Preview changes|পরিবর্তন দেখুন|बदलाव देखें
Quality %|গুণমান %|गुणवत्ता %
Question|প্রশ্ন|प्रश्न
Rectangle|আয়তক্ষেত্র|आयत
Remove|সরান|हटाएँ
Repeat daily|প্রতিদিন|हर दिन
Reset|আবার শুরু করুন|रीसेट
Restore previous list|আগের তালিকা ফেরান|पिछली सूची बहाल करें
Saturation %|রঙের তীব্রতা %|रंग की तीव्रता %
Save fillable PDF|পূরণযোগ্য PDF সংরক্ষণ করুন|भरने योग्य PDF सहेजें
Saved only in this browser.|শুধু এই ব্রাউজারে সংরক্ষিত।|केवल इस ब्राउज़र में सहेजा गया।
Scale|স্কেল|पैमाना
Scan color|স্ক্যানের রং|स्कैन का रंग
Seconds|সেকেন্ড|सेकंड
Set alarm|অ্যালার্ম দিন|अलार्म लगाएँ
Simple interest|সরল সুদ|साधारण ब्याज
Site address|সাইটের ঠিকানা|साइट का पता
Size|মাপ|आकार
Size (pt)|মাপ (pt)|आकार (pt)
Size in points|পয়েন্টে মাপ|पॉइंट में आकार
Slide text|স্লাইডের লেখা|स्लाइड का टेक्स्ट
Social post or reel URL|পোস্ট বা রিলের লিংক|पोस्ट या रील का लिंक
Source language code|মূল ভাষার কোড|मूल भाषा का कोड
Start|শুরু|शुरू
Start camera|ক্যামেরা চালু করুন|कैमरा शुरू करें
Start checks|পরীক্ষা শুরু করুন|जाँच शुरू करें
Summarize|সারাংশ তৈরি করুন|सारांश बनाएँ
Target language code|অনুবাদের ভাষার কোড|लक्ष्य भाषा का कोड
Text|লেখা|टेक्स्ट
Text size (% of width)|লেখার মাপ (প্রস্থের %)|टेक्स्ट का आकार (चौड़ाई का %)
Text to place|যে লেখা বসাবেন|लगाने वाला टेक्स्ट
Tolerance|সহনসীমা|सहनशीलता
Tool|টুল|टूल
Top caption|উপরের লেখা|ऊपर का कैप्शन
Top center|উপরে মাঝে|ऊपर बीच में
Top left|উপরে বাঁ দিকে|ऊपर बाएँ
Top right|উপরে ডান দিকে|ऊपर दाएँ
Translate text|লেখা অনুবাদ করুন|टेक्स्ट का अनुवाद करें
Type|ধরন|प्रकार
Typeface|ফন্টের ধরন|फ़ॉन्ट शैली
Undo last|শেষ পরিবর্তন বাতিল|पिछला बदलाव हटाएँ
Undo region|শেষ অংশ বাতিল|पिछला क्षेत्र हटाएँ
Vertical|উল্লম্ব|लंबवत
Web address|ওয়েব ঠিকানা|वेब पता
Width|প্রস্থ|चौड़ाई
Width (px)|প্রস্থ (px)|चौड़ाई (px)
YouTube video URL|ইউটিউব ভিডিওর লিংক|यूट्यूब वीडियो का लिंक
Pause|বিরতি|रोकें
Resume|আবার চালান|जारी रखें
Cancel|বাতিল|रद्द करें
Download|ডাউনলোড|डाउनलोड
Retry|আবার চেষ্টা করুন|दोबारा प्रयास करें
Save and queue|সংরক্ষণ করে সারিতে রাখুন|सहेजकर कतार में जोड़ें
Batch queue|ফাইলের সারি|फ़ाइल कतार
Workflow|কাজের ধাপ|कार्यक्रम
Quick tour|দ্রুত পরিচিতি|परिचय
Close|বন্ধ করুন|बंद करें
Accent|রং|रंग
Compact cards|ছোট কার্ড|छोटे कार्ड
Show every tool on the dashboard|সব টুল দেখান|सभी टूल दिखाएँ
Hide recent tools|সাম্প্রতিক টুল লুকান|हाल के टूल छिपाएँ
Haptic feedback|কম্পন|कंपन
Private mode · clear and stop activity history|ব্যক্তিগত মোড · ইতিহাস মুছে সংরক্ষণ বন্ধ করুন|निजी मोड · इतिहास मिटाएँ और रिकॉर्डिंग बंद करें
Preview images and PDFs before downloading|ডাউনলোডের আগে ছবি ও PDF দেখুন|डाउनलोड से पहले फ़ोटो और PDF देखें
Move up|উপরে নিন|ऊपर करें
Move down|নিচে নিন|नीचे करें
Import|আমদানি|आयात
Next|পরবর্তী|अगला
Previous|আগের|पिछला
Back|ফিরুন|वापस
Done|সম্পন্ন|पूरा हुआ`;
export function localize() {
  if (lang !== "bn" && lang !== "hi") return;
  const words = new Map(
    rows.split("\n").map((row) => {
      const a = row.split("|");
      return [a[0], a[lang === "bn" ? 1 : 2]] as const;
    }),
  );
  tools.forEach(([name], i) => words.set(name, title(i, name)));
  function visit(el: Element) {
    if (
      el.closest(
        "#out,#result,#queue,.jobRow,textarea,.readout,.pad,.log,.shortcut",
      )
    )
      return;
    if (el.matches("article")) return;
    if (el.matches("label,button,option,small,summary,p,h2,h3,a,strong")) {
      for (const n of Array.from(el.childNodes)) {
        if (n.nodeType !== Node.TEXT_NODE) continue;
        const key = n.textContent?.trim() || "",
          val = words.get(key);
        if (!val || key === val) continue;
        if (el instanceof HTMLOptionElement && !el.hasAttribute("value"))
          el.value = el.value;
        n.textContent = n.textContent!.replace(key, val);
      }
    }
    for (const child of el.children) visit(child);
  }
  for (const panel of document.querySelectorAll(
    "dialog,#groups,#footlinks,#promo,#cards",
  )) {
    visit(panel);
    new MutationObserver((ms) => {
      for (const mutation of ms) {
        for (const node of mutation.addedNodes)
          if (node instanceof Element) visit(node);
          else if (node.parentElement) visit(node.parentElement);
      }
    }).observe(panel, { subtree: true, childList: true });
  }
}

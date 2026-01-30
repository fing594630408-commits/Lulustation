// 全局状态管理
const AppState = {
    // 用户状态
    userStatus: null, // student, work, rest, unsure
    
    // 动态状态变量
    interactionFrequency: 'low', // low, medium, high
    inputDepth: 'browse_only', // browse_only, short_input, long_input
    preferredModules: [], // journal, breathing, distraction
    recentVisitGap: 'same_day', // same_day, 1-3_days, 4-7_days, long_gap
    riskFlag: 'none', // none, mild, elevated
    
    // 互动追踪
    visitCount: 0,
    moduleUsage: {},
    inputCount: 0,
    lastVisit: null,
    
    // 今日状态
    todayEmotion: null,
    todayJournal: '',
    
    // 自测结果
    assessmentResults: [],
    
    // 记忆游戏状态
    memoryGame: {
        currentLevel: 1,
        score: 0
    }
};

// 本地存储管理
class StorageManager {
    static saveState() {
        try {
            localStorage.setItem('appState', JSON.stringify(AppState));
        } catch (error) {
            console.error('Error saving state:', error);
        }
    }
    
    static loadState() {
        try {
            const savedState = localStorage.getItem('appState');
            if (savedState) {
                const parsedState = JSON.parse(savedState);
                Object.assign(AppState, parsedState);
                
                // 计算最近访问间隔
                if (AppState.lastVisit) {
                    const lastVisitDate = new Date(AppState.lastVisit);
                    const today = new Date();
                    const daysGap = Math.floor((today - lastVisitDate) / (1000 * 60 * 60 * 24));
                    
                    if (daysGap === 0) {
                        AppState.recentVisitGap = 'same_day';
                    } else if (daysGap <= 3) {
                        AppState.recentVisitGap = '1-3_days';
                    } else if (daysGap <= 7) {
                        AppState.recentVisitGap = '4-7_days';
                    } else {
                        AppState.recentVisitGap = 'long_gap';
                    }
                }
                
                // 更新访问计数
                AppState.visitCount++;
                AppState.lastVisit = new Date().toISOString();
                
                // 更新互动频率
                if (AppState.visitCount >= 5) {
                    AppState.interactionFrequency = 'high';
                } else if (AppState.visitCount >= 2) {
                    AppState.interactionFrequency = 'medium';
                }
            } else {
                // 首次访问
                AppState.visitCount = 1;
                AppState.lastVisit = new Date().toISOString();
            }
        } catch (error) {
            console.error('Error loading state:', error);
            // 重置状态
            AppState.visitCount = 1;
            AppState.lastVisit = new Date().toISOString();
        }
    }
    
    static clearState() {
        try {
            localStorage.removeItem('appState');
            Object.assign(AppState, {
                userStatus: null,
                interactionFrequency: 'low',
                inputDepth: 'browse_only',
                preferredModules: [],
                recentVisitGap: 'same_day',
                riskFlag: 'none',
                visitCount: 1,
                moduleUsage: {},
                inputCount: 0,
                lastVisit: new Date().toISOString(),
                todayEmotion: null,
                todayJournal: '',
                assessmentResults: [],
                memoryGame: {
                    currentLevel: 1,
                    score: 0
                }
            });
        } catch (error) {
            console.error('Error clearing state:', error);
        }
    }
}

// 互动追踪
class InteractionTracker {
    static trackModuleUsage(moduleName) {
        if (!AppState.moduleUsage[moduleName]) {
            AppState.moduleUsage[moduleName] = 0;
        }
        AppState.moduleUsage[moduleName]++;
        
        // 更新首选模块
        if (!AppState.preferredModules.includes(moduleName)) {
            AppState.preferredModules.push(moduleName);
        }
        
        // 按使用频率排序
        AppState.preferredModules.sort((a, b) => 
            (AppState.moduleUsage[b] || 0) - (AppState.moduleUsage[a] || 0)
        );
        
        // 只保留前3个
        AppState.preferredModules = AppState.preferredModules.slice(0, 3);
        
        StorageManager.saveState();
    }
    
    static trackInput(inputLength) {
        AppState.inputCount++;
        
        // 更新输入深度
        if (inputLength > 100) {
            AppState.inputDepth = 'long_input';
        } else if (inputLength > 0) {
            AppState.inputDepth = 'short_input';
        }
        
        StorageManager.saveState();
    }
    
    static getVisitMessage() {
        switch (AppState.recentVisitGap) {
            case 'same_day':
                return '很高兴你今天又来了。';
            case '1-3_days':
                return '你不需要解释，很高兴你又来了。';
            case '4-7_days':
                return '好久不见，欢迎回来。';
            case 'long_gap':
                return '你不需要解释，很高兴你回来了。';
            default:
                return '你好，今天我在这里陪你。';
        }
    }
    
    static getBrowsingOnlyMessage() {
        return '你不需要回复，只是看看也可以。';
    }
}

// 温和心理自测
class AssessmentManager {
    static questions = [
        {
            id: 1,
            question: '最近几天，你感觉自己的精力怎么样？',
            options: [
                '还可以，能应付日常事务',
                '有点疲惫，需要更多休息',
                '很疲惫，做什么都觉得累',
                '完全没有精力，什么都不想做'
            ]
        },
        {
            id: 2,
            question: '你最近的睡眠情况如何？',
            options: [
                '睡眠质量不错，起床后感觉精神',
                '有时候会失眠或早醒',
                '经常失眠或早醒，起床后感觉疲惫',
                '几乎无法入睡，或者一直想睡觉'
            ]
        },
        {
            id: 3,
            question: '你最近对平时喜欢的事情还有兴趣吗？',
            options: [
                '和以前一样有兴趣',
                '兴趣有所下降，但还能享受',
                '几乎没有兴趣了',
                '完全失去了兴趣'
            ]
        },
        {
            id: 4,
            question: '你最近的情绪状态是怎样的？',
            options: [
                '大多数时候感觉平静或愉快',
                '有时候会感到低落或焦虑',
                '经常感到低落或焦虑',
                '几乎一直感到低落或焦虑'
            ]
        },
        {
            id: 5,
            question: '你最近的食欲如何？',
            options: [
                '食欲正常',
                '有时候会没有食欲',
                '经常没有食欲，或者暴饮暴食',
                '完全没有食欲，或者无法控制地暴饮暴食'
            ]
        }
    ];
    
    static startAssessment() {
        const questionsContainer = document.getElementById('assessmentQuestions');
        questionsContainer.innerHTML = '';
        
        this.questions.forEach((q, index) => {
            const questionElement = document.createElement('div');
            questionElement.className = 'question';
            questionElement.innerHTML = `
                <p>${index + 1}. ${q.question}</p>
                <div class="question-options">
                    ${q.options.map((option, i) => `
                        <button class="question-option" data-question="${q.id}" data-option="${i}">
                            ${option}
                        </button>
                    `).join('')}
                </div>
            `;
            questionsContainer.appendChild(questionElement);
        });
        
        // 添加选项点击事件
        document.querySelectorAll('.question-option').forEach(btn => {
            btn.addEventListener('click', function() {
                // 移除同题其他选项的选中状态
                const questionId = this.dataset.question;
                document.querySelectorAll(`[data-question="${questionId}"]`).forEach(b => {
                    b.classList.remove('selected');
                });
                // 添加当前选项的选中状态
                this.classList.add('selected');
            });
        });
        
        // 显示提交按钮
        const submitButton = document.createElement('button');
        submitButton.id = 'submitAssessment';
        submitButton.className = 'btn';
        submitButton.textContent = '提交';
        questionsContainer.appendChild(submitButton);
        
        // 添加提交事件
        submitButton.addEventListener('click', () => this.submitAssessment());
        
        // 隐藏开始按钮
        document.getElementById('startAssessment').style.display = 'none';
    }
    
    static submitAssessment() {
        const selectedOptions = [];
        let allAnswered = true;
        
        // 收集答案
        this.questions.forEach(q => {
            const selectedOption = document.querySelector(`[data-question="${q.id}"].selected`);
            if (selectedOption) {
                selectedOptions.push(parseInt(selectedOption.dataset.option));
            } else {
                allAnswered = false;
            }
        });
        
        if (!allAnswered) {
            alert('请回答所有问题');
            return;
        }
        
        // 计算结果
        const totalScore = selectedOptions.reduce((sum, score) => sum + score, 0);
        
        // 生成反馈
        const resultElement = document.getElementById('assessmentResult');
        resultElement.innerHTML = '';
        
        // 基础反馈
        const feedback = {
            statement: '你最近可能真的很辛苦。',
            reassurance: '这并不说明你不行，只是你现在需要被照顾。',
            comfort: '',
            suggestions: [],
            support: '如果你感觉难以承受，记得寻求专业帮助。'
        };
        
        // 根据分数调整反馈
        if (totalScore <= 5) {
            feedback.comfort = '你现在的状态还不错，继续保持。';
            feedback.suggestions = [
                '保持规律的作息时间',
                '继续做你喜欢的事情'
            ];
        } else if (totalScore <= 10) {
            feedback.comfort = '你现在有些疲惫，需要更多的休息和照顾。';
            feedback.suggestions = [
                '尝试每天做一些简单的放松练习',
                '确保充足的睡眠时间'
            ];
        } else if (totalScore <= 15) {
            feedback.comfort = '你现在感觉很辛苦，给自己更多的宽容和时间。';
            feedback.suggestions = [
                '尝试一些温和的身体活动，比如散步',
                '和信任的人分享你的感受'
            ];
        } else {
            feedback.comfort = '你现在非常辛苦，这不是你的错，你值得被帮助。';
            feedback.suggestions = [
                '考虑寻求专业心理咨询',
                '给自己设定一些非常小的、可实现的目标'
            ];
            // 提高风险标志
            AppState.riskFlag = 'elevated';
        }
        
        // 显示结果
        resultElement.innerHTML = `
            <p>${feedback.statement}</p>
            <p>${feedback.reassurance}</p>
            <p>${feedback.comfort}</p>
            <p>建议：</p>
            <ul>
                ${feedback.suggestions.map(s => `<li>${s}</li>`).join('')}
            </ul>
            <p>${feedback.support}</p>
        `;
        
        resultElement.classList.add('active');
        
        // 保存结果
        AppState.assessmentResults.push({
            date: new Date().toISOString(),
            score: totalScore,
            feedback: feedback
        });
        
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('assessment');
        
        StorageManager.saveState();
    }
}

// 今日状态记录
class JournalManager {
    static saveJournal() {
        const emotion = AppState.todayEmotion;
        const journalText = document.getElementById('journalText').value;
        
        // 保存状态
        AppState.todayEmotion = emotion;
        AppState.todayJournal = journalText;
        
        // 生成响应
        const responseElement = document.getElementById('journalResponse');
        
        let response = '';
        if (journalText) {
            // 有输入
            InteractionTracker.trackInput(journalText.length);
            
            // 生成镜像响应
            response = `
                <p>听起来你今天${emotion ? '感觉' + this.getEmotionText(emotion) : ''}。</p>
                <p>你愿意写下来，本身就很不简单。</p>
                <p>谢谢你的分享，我在这里陪着你。</p>
            `;
        } else {
            // 无输入
            response = `
                <p>今天${emotion ? '你感觉' + this.getEmotionText(emotion) : '你来了'}。</p>
                <p>没关系，不想说什么也可以。</p>
                <p>我在这里陪着你。</p>
            `;
        }
        
        responseElement.innerHTML = response;
        responseElement.classList.add('active');
        
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('journal');
        
        // 保存日记后更新推荐
        RecommendationManager.displayRecommendation();
        
        StorageManager.saveState();
    }
    
    static getEmotionText(emotion) {
        const emotionMap = {
            calm: '平静',
            tired: '疲惫',
            anxious: '焦虑',
            down: '低落'
        };
        return emotionMap[emotion] || '';
    }
}

// 修复练习模块
class ExerciseManager {
    static exercises = {
        breathing: {
            title: '深呼吸练习',
            content: `
                <p>找一个舒适的位置坐下或躺下。</p>
                <p>跟随动画的节奏：</p>
                <div class="breathing-animation" style="margin: 2rem 0;">
                    <div class="breathing-circle" style="width: 150px; height: 150px; border-radius: 50%; background-color: #a8d8ea; opacity: 0.7; margin: 0 auto; animation: breathing 4s ease-in-out infinite;"></div>
                </div>
                <p><strong>吸气</strong>：当圆圈变大时，慢慢吸气，数到4</p>
                <p><strong>屏息</strong>：当圆圈达到最大时，保持呼吸，数到2</p>
                <p><strong>呼气</strong>：当圆圈变小时，慢慢呼气，数到6</p>
                <p>重复这个过程，直到感觉平静下来。</p>
            `
        },
        naming: {
            title: '感受命名',
            content: `
                <p>现在，花一点时间感受你身体里的情绪。</p>
                <p>尝试给这些情绪起个名字：</p>
                <ul>
                    <li>这是焦虑吗？</li>
                    <li>这是悲伤吗？</li>
                    <li>这是愤怒吗？</li>
                    <li>这是恐惧吗？</li>
                </ul>
                <p>记住，所有的情绪都是正常的，没有好坏之分。</p>
                <p>试着对自己说："我现在感到____，这是可以的。"</p>
            `
        },
        observation: {
            title: '此刻观察',
            content: `
                <p>现在，将注意力集中在当下：</p>
                <p><strong>你看到了什么？</strong></p>
                <p>注意周围的物体、颜色、形状。</p>
                <p><strong>你听到了什么？</strong></p>
                <p>注意周围的声音，不管多小。</p>
                <p><strong>你感受到了什么？</strong></p>
                <p>注意你的身体感觉，椅子对你的支撑，空气对你皮肤的感觉。</p>
                <p>这就是当下，你在这里，安全地存在着。</p>
            `
        },
        senses: {
            title: '五感练习',
            content: `
                <p>现在，依次激活你的五种感官：</p>
                <p><strong>视觉</strong>：找到一个你喜欢的颜色或形状，专注地看它。</p>
                <p><strong>听觉</strong>：注意一个温和的声音，比如远处的鸟鸣或风扇的声音。</p>
                <p><strong>触觉</strong>：感受你手的温度，或者衣服对你皮肤的感觉。</p>
                <p><strong>嗅觉</strong>：注意周围的气味，不管多淡。</p>
                <p><strong>味觉</strong>：注意你嘴里的味道，或者想象一个你喜欢的味道。</p>
                <p>通过这种方式，将你的注意力带回身体，带回当下。</p>
            `
        }
    };
    
    static startExercise(exerciseName) {
        const exercise = this.exercises[exerciseName];
        if (!exercise) return;
        
        // 显示模态框
        const modal = document.getElementById('exerciseModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalContent = document.getElementById('modalContent');
        
        modalTitle.textContent = exercise.title;
        modalContent.innerHTML = exercise.content;
        modal.classList.add('active');
        
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('breathing');
        
        StorageManager.saveState();
    }
}

// 注意力转移空间
class DistractionManager {
    static memoryGameState = {
        currentLevel: 1,
        score: 0,
        currentSequence: '',
        isShowing: false
    };
    
    static initMemoryGame() {
        // 绑定开始游戏按钮事件
        document.getElementById('startMemoryGame').addEventListener('click', () => {
            this.startMemoryGame();
        });
        
        // 绑定检查答案按钮事件
        document.getElementById('checkMemoryAnswer').addEventListener('click', () => {
            this.checkMemoryAnswer();
        });
        
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('distraction');
    }
    
    static startMemoryGame() {
        // 生成随机数字序列
        const sequenceLength = this.memoryGameState.currentLevel + 2;
        let sequence = '';
        for (let i = 0; i < sequenceLength; i++) {
            sequence += Math.floor(Math.random() * 10);
        }
        this.memoryGameState.currentSequence = sequence;
        
        // 显示数字序列
        const display = document.getElementById('memoryDisplay');
        display.textContent = sequence;
        this.memoryGameState.isShowing = true;
        
        // 禁用输入和检查按钮
        document.getElementById('memoryInput').disabled = true;
        document.getElementById('checkMemoryAnswer').disabled = true;
        document.getElementById('startMemoryGame').disabled = true;
        
        // 3秒后隐藏数字
        setTimeout(() => {
            display.textContent = '...';
            this.memoryGameState.isShowing = false;
            
            // 启用输入和检查按钮
            document.getElementById('memoryInput').disabled = false;
            document.getElementById('checkMemoryAnswer').disabled = false;
            document.getElementById('memoryInput').focus();
        }, 3000);
    }
    
    static checkMemoryAnswer() {
        const userInput = document.getElementById('memoryInput').value;
        const correctSequence = this.memoryGameState.currentSequence;
        const display = document.getElementById('memoryDisplay');
        
        if (userInput === correctSequence) {
            // 答对了
            this.memoryGameState.score += 10 * this.memoryGameState.currentLevel;
            this.memoryGameState.currentLevel++;
            display.textContent = '正确！下一关';
        } else {
            // 答错了
            display.textContent = `错误！正确答案是 ${correctSequence}`;
            this.memoryGameState.currentLevel = 1;
            this.memoryGameState.score = 0;
        }
        
        // 更新得分显示
        document.getElementById('memoryScore').textContent = `得分：${this.memoryGameState.score}`;
        
        // 清空输入框
        document.getElementById('memoryInput').value = '';
        
        // 禁用输入和检查按钮，启用开始按钮
        document.getElementById('memoryInput').disabled = true;
        document.getElementById('checkMemoryAnswer').disabled = true;
        document.getElementById('startMemoryGame').disabled = false;
        
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('distraction');
        
        StorageManager.saveState();
    }
}

// 推荐内容数据库
const RecommendationDatabase = {
    // 书籍推荐
    books: [
        {
            title: "《小王子》",
            author: "安托万·德·圣-埃克苏佩里",
            quote: "真正重要的东西，用眼睛是看不见的，只有用心才能看见。",
            emotion: ["down", "anxious"],
            category: "inspirational"
        },
        {
            title: "《活着》",
            author: "余华",
            quote: "人是为活着本身而活着，而不是为了活着之外的任何事物所活着。",
            emotion: ["down", "tired"],
            category: "life"
        },
        {
            title: "《被讨厌的勇气》",
            author: "岸见一郎",
            quote: "你的人生取决于你自己，而不是别人的评价。",
            emotion: ["anxious", "down"],
            category: "self-help"
        },
        {
            title: "《人间值得》",
            author: "中村恒子",
            quote: "人生不必太用力，坦率地接受每一天。",
            emotion: ["tired", "anxious"],
            category: "life"
        },
        {
            title: "《你今天真好看》",
            author: "莉兹·克里莫",
            quote: "有时候，你只需要一个拥抱，就能感觉好起来。",
            emotion: ["down", "calm"],
            category: "warm"
        }
    ],
    
    // 音乐推荐
    music: [
        {
            title: "《River Flows in You》",
            artist: "李闰珉",
            description: "轻柔的钢琴曲，如流水般舒缓心灵",
            emotion: ["anxious", "tired"],
            category: "calm"
        },
        {
            title: "《Weightless》",
            artist: "Marconi Union",
            description: "被科学证明具有减压效果的音乐",
            emotion: ["anxious", "down"],
            category: "relaxing"
        },
        {
            title: "《Clair de Lune》",
            artist: "德彪西",
            description: "月光奏鸣曲，温柔而宁静",
            emotion: ["down", "calm"],
            category: "classical"
        },
        {
            title: "《Happy》",
            artist: "Pharrell Williams",
            description: "充满活力的歌曲，让人感到快乐",
            emotion: ["down", "tired"],
            category: "uplifting"
        },
        {
            title: "《Breath of Life》",
            artist: "Audio Machine",
            description: "大气而宁静的音乐，适合冥想",
            emotion: ["anxious", "calm"],
            category: "meditation"
        }
    ],
    
    // 画作推荐
    art: [
        {
            title: "《星夜》",
            artist: "文森特·梵高",
            description: "夜空中旋转的星星和月亮，充满生命力",
            emotion: ["down", "anxious"],
            category: "inspirational"
        },
        {
            title: "《睡莲》",
            artist: "克劳德·莫奈",
            description: "水面上的睡莲，宁静而美丽",
            emotion: ["anxious", "calm"],
            category: "peaceful"
        },
        {
            title: "《向日葵》",
            artist: "文森特·梵高",
            description: "明亮的向日葵，象征着希望和活力",
            emotion: ["down", "tired"],
            category: "uplifting"
        },
        {
            title: "《记忆的永恒》",
            artist: "萨尔瓦多·达利",
            description: "融化的时钟，挑战我们对时间的感知",
            emotion: ["anxious", "calm"],
            category: "thoughtful"
        },
        {
            title: "《春天的果园》",
            artist: "古斯塔夫·克里姆特",
            description: "盛开的果树，象征着新的开始",
            emotion: ["down", "tired"],
            category: "hopeful"
        }
    ],
    
    // 视频推荐
    videos: [
        {
            title: "《大自然的治愈力量》",
            description: "10分钟的自然风景视频，包含流水、鸟鸣和阳光",
            emotion: ["anxious", "tired"],
            category: "nature"
        },
        {
            title: "《猫咪放松视频》",
            description: "可爱的猫咪视频，帮助缓解压力",
            emotion: ["down", "anxious"],
            category: "cute"
        },
        {
            title: "《短时间冥想指南》",
            description: "5分钟的引导式冥想，帮助你放松身心",
            emotion: ["anxious", "tired"],
            category: "meditation"
        },
        {
            title: "《创意手工制作》",
            description: "简单的手工制作教程，适合放松心情",
            emotion: ["down", "calm"],
            category: "creative"
        },
        {
            title: "《励志演讲片段》",
            description: "3分钟的励志演讲，给你力量和希望",
            emotion: ["down", "tired"],
            category: "inspirational"
        }
    ]
};

// 推荐管理器
class RecommendationManager {
    static getTodayKey() {
        // 获取今天的日期作为键，确保每天的推荐不同
        const today = new Date();
        return `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
    }
    
    static getRecommendedContent() {
        const todayKey = this.getTodayKey();
        const emotion = AppState.todayEmotion || 'calm';
        
        // 检查是否已经有今天的推荐
        let todayRecommendation = localStorage.getItem(`recommendation_${todayKey}`);
        
        if (!todayRecommendation) {
            // 没有今天的推荐，生成一个新的
            todayRecommendation = this.generateRecommendation(emotion);
            localStorage.setItem(`recommendation_${todayKey}`, JSON.stringify(todayRecommendation));
        } else {
            todayRecommendation = JSON.parse(todayRecommendation);
        }
        
        return todayRecommendation;
    }
    
    static generateRecommendation(emotion) {
        // 从所有类别中随机选择一种类型
        const contentTypes = ['books', 'music', 'art', 'videos'];
        const selectedType = contentTypes[Math.floor(Math.random() * contentTypes.length)];
        
        // 获取对应类型的内容
        const contentList = RecommendationDatabase[selectedType];
        
        // 过滤出适合当前情绪的内容
        const suitableContent = contentList.filter(item => 
            item.emotion.includes(emotion) || item.emotion.includes('calm')
        );
        
        // 随机选择一个内容
        const selectedContent = suitableContent[Math.floor(Math.random() * suitableContent.length)];
        
        return {
            type: selectedType,
            content: selectedContent
        };
    }
    
    static displayRecommendation() {
        const recommendation = this.getRecommendedContent();
        const container = document.getElementById('dailyRecommendation');
        
        let html = '';
        
        switch (recommendation.type) {
            case 'books':
                html = `
                    <div class="recommendation-card book">
                        <h3>📚 书籍推荐</h3>
                        <h4>${recommendation.content.title}</h4>
                        <p class="author">作者：${recommendation.content.author}</p>
                        <blockquote>"${recommendation.content.quote}"</blockquote>
                        <p class="reason">希望这段话能给你一些启发和力量。</p>
                    </div>
                `;
                break;
            case 'music':
                html = `
                    <div class="recommendation-card music">
                        <h3>🎵 音乐推荐</h3>
                        <h4>${recommendation.content.title}</h4>
                        <p class="artist">艺术家：${recommendation.content.artist}</p>
                        <p class="description">${recommendation.content.description}</p>
                        <p class="reason">这是一首非常舒缓的音乐，希望它能带给你平静和放松。</p>
                    </div>
                `;
                break;
            case 'art':
                html = `
                    <div class="recommendation-card art">
                        <h3>🖼 画作推荐</h3>
                        <h4>${recommendation.content.title}</h4>
                        <p class="artist">艺术家：${recommendation.content.artist}</p>
                        <p class="description">${recommendation.content.description}</p>
                        <p class="reason">这是一幅非常美丽的画作，希望它的描述能带给你美的感受和内心的平静。</p>
                    </div>
                `;
                break;
            case 'videos':
                html = `
                    <div class="recommendation-card video">
                        <h3>🎬 视频推荐</h3>
                        <h4>${recommendation.content.title}</h4>
                        <p class="description">${recommendation.content.description}</p>
                        <p class="reason">这是一个非常适合放松心情的视频，希望它能带给你一些快乐和宁静。</p>
                    </div>
                `;
                break;
        }
        
        container.innerHTML = html;
    }
    
    static refreshRecommendation() {
        const todayKey = this.getTodayKey();
        // 删除今天的推荐，生成新的
        localStorage.removeItem(`recommendation_${todayKey}`);
        this.displayRecommendation();
        // 跟踪模块使用
        InteractionTracker.trackModuleUsage('recommendation');
    }
}

// 风险识别与处理
class RiskManager {
    static checkRisk(input) {
        // 关键词检测
        const riskKeywords = [
            '不想活', '想死', '自杀', '结束生命',
            '绝望', '没有希望', '活着没意思', '生不如死'
        ];
        
        const lowerInput = input.toLowerCase();
        for (const keyword of riskKeywords) {
            if (lowerInput.includes(keyword)) {
                return 'elevated';
            }
        }
        
        return 'none';
    }
    
    static handleRisk(level) {
        if (level === 'elevated') {
            // 显示安全提示
            alert('如果你现在感觉非常困难，请记得你不是一个人。请立即联系心理热线：400-161-9995，或联系你信任的人。');
            
            // 更新风险标志
            AppState.riskFlag = 'elevated';
            StorageManager.saveState();
        }
    }
}

// 初始化每日推荐
function initRecommendation() {
    RecommendationManager.displayRecommendation();
    
    // 绑定刷新按钮事件
    document.getElementById('refreshRecommendation').addEventListener('click', () => {
        RecommendationManager.refreshRecommendation();
    });
}

// 初始化
function initApp() {
    // 加载状态
    StorageManager.loadState();
    
    // 更新欢迎信息
    document.getElementById('welcomeText').textContent = InteractionTracker.getVisitMessage();
    
    // 生活状态选择
    document.querySelectorAll('.status-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const status = this.dataset.status;
            AppState.userStatus = status;
            
            // 隐藏模态框
            document.getElementById('statusModal').classList.remove('active');
            
            StorageManager.saveState();
        });
    });
    
    // 温和心理自测
    document.getElementById('startAssessment').addEventListener('click', () => {
        AssessmentManager.startAssessment();
    });
    
    // 情绪选择
    document.querySelectorAll('.emotion-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // 移除其他按钮的选中状态
            document.querySelectorAll('.emotion-btn').forEach(b => {
                b.classList.remove('selected');
            });
            // 添加当前按钮的选中状态
            this.classList.add('selected');
            // 保存情绪
            AppState.todayEmotion = this.dataset.emotion;
        });
    });
    
    // 保存日记
    document.getElementById('saveJournal').addEventListener('click', () => {
        JournalManager.saveJournal();
    });
    
    // 练习按钮
    document.querySelectorAll('.exercise-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const exercise = this.dataset.exercise;
            ExerciseManager.startExercise(exercise);
        });
    });
    
    // 关闭模态框
    document.getElementById('closeModal').addEventListener('click', () => {
        document.getElementById('exerciseModal').classList.remove('active');
    });
    
    // 初始化记忆游戏
    DistractionManager.initMemoryGame();
    
    // 输入风险检测
    document.getElementById('journalText').addEventListener('input', function() {
        const riskLevel = RiskManager.checkRisk(this.value);
        if (riskLevel === 'elevated') {
            RiskManager.handleRisk(riskLevel);
        }
    });
    
    // 页面离开前保存状态
    window.addEventListener('beforeunload', () => {
        StorageManager.saveState();
    });
    
    // 初始化每日推荐
    initRecommendation();
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', initApp);

// 添加工厂叶子元素
const addLeaves = () => {
    const leavesElement = document.querySelector('.leaves');
    if (leavesElement) {
        leavesElement.innerHTML = `
            <div class="leaf"></div>
            <div class="leaf"></div>
        `;
    }
};

// 页面加载完成后添加工厂叶子
window.addEventListener('DOMContentLoaded', addLeaves);
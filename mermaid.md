# AWS System Architecture: AI Meeting Transcription & Insights

This document outlines the cloud infrastructure and data flow for a scalable, AI-driven meeting transcription and Q&A system on **Amazon Web Services (AWS)**: **Frontend / Backend on AWS Fargate**, **Amazon Bedrock AgentCore** for agent orchestration, **Claude** and **Google Gemini** accessed **via Bedrock API** (where your program routes them), **Whisper / Hybrid ASR**, **speaker diarization**, **Amazon S3**, **Amazon RDS**, and a **transcription processing engine** that merges ASR and diarization and feeds **AgentCore** and **Gemini**. Mermaid diagrams use **linear (straight) connectors** for readability.

---

## 1. Component Mapping & Strategy

| **Application Component**           | **AWS / External Service**                    | **Description**                                                                                                                                                           |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend UI & backend               | **AWS Fargate** + ALB / CloudFront            | HTTPS entry; presigned S3 uploads; app state in RDS; drives AgentCore for LLM / orchestration.                                                                            |
| Authentication & security baseline  | Amazon Cognito, KMS, CloudTrail, IAM          | Identity (e.g. SSO + MFA with VTC ADFS / Azure AD), encryption, audit, least privilege.                                                                                   |
| Audio ingestion                     | Amazon S3 + presigned URLs                    | Direct client uploads; artifacts for ASR pipeline.                                                                                                                        |
| Task queuing                        | Amazon SQS (FIFO)                             | Sequenced transcription tasks to workers.                                                                                                                                 |
| Whisper E2E ASR                     | Amazon EC2 (GPU)                              | Full-audio speech-to-text.                                                                                                                                                |
| Hybrid ASR                          | AWS Fargate                                   | Alternate ASR path; verbatim-oriented output.                                                                                                                             |
| Speaker diarization                 | AWS Lambda                                    | Post-ASR diarization; trainable / can improve over time.                                                                                                                  |
| **Transcription processing engine** | AWS Fargate (or ECS)                          | Merges Whisper, Hybrid ASR, and diarization; **unified job state** to Gemini; metadata to RDS; **feedback to AgentCore**.                                                 |
| **Agent orchestration**             | **Amazon Bedrock AgentCore**                  | Central hub: invokes **Claude** and **Gemini via Bedrock API**, S3/RDS access, observability patterns.                                                                    |
| **Claude (models via Bedrock)**     | **Amazon Bedrock**                            | e.g. Claude 3.5 Sonnet / Haiku per your model allow-list.                                                                                                                 |
| **Gemini (via Bedrock API)**        | **Google Gemini** through **Bedrock** surface | e.g. 3.1 Pro / Flash when exposed through Bedrock—enables **Bedrock logging** for those invocations.                                                                      |
| State & metadata                    | **Amazon RDS**                                | Job state, speakers, app metadata; **AgentCore**, Fargate app, and the **transcription engine** read/write; Gemini↔RDS is optional and omitted in the compressed diagram. |

**LLM / logging note**

- **AgentCore** can orchestrate calls to **foundation models inside and outside** Bedrock; when **Gemini is invoked through Bedrock-managed APIs**, you can use **Amazon Bedrock** logging and monitoring for those calls. Direct **Google Cloud** endpoints from your runtime are governed separately—align with your VTC / compliance boundary.

---

## 2. Infrastructure Architecture Diagram

Physical layout aligned with the **icon map**: identity & HTTPS edge, **Fargate** app, **Bedrock AgentCore**, **Claude** + **Gemini (via Bedrock API)**, S3 / SQS / ASR workers, **transcription processing engine**, **RDS**. **Straight link style** in Mermaid (`curve: linear`). **AppSync is not used.**

---

```mermaid
%%{init: {'flowchart': {'curve': 'linear'}}}%%
flowchart TB

    WebClient["Client / User"]

    subgraph awsCloud["AWS Cloud Environment"]
        subgraph edgeSec["Edge and security"]
            Cognito["Amazon Cognito\nSSO + MFA • VTC ADFS / Azure AD"]
            Sec["Security & governance\nKMS • CloudTrail • IAM"]
            ALB["ALB / CloudFront\nHTTPS entry"]
        end

        Fargate["Frontend / Backend\nAWS Fargate"]
        AgentCore["Amazon Bedrock\nAgentCore"]
        Claude["Claude 3.5 Sonnet / Haiku\nvia Bedrock API"]
        Gemini["Google Gemini API\n3.1 Pro / Flash\nvia Bedrock API"]

        subgraph asrPipeline["Transcription pipeline"]
            Whisper["Whisper E2E ASR\nEC2 GPU"]
            HybridASR["Hybrid ASR API\nFargate"]
            LambdaDir["Speaker diarization\nLambda • trainable"]
            TxnEng["Transcription processing engine\nmerge ASR + diarization"]
        end

        subgraph queuesStorage["Queues and storage"]
            S3["Amazon S3\naudio & artifacts"]
            SQS["Amazon SQS FIFO\ntask queue"]
            RDS[(Amazon RDS\nrelational state & metadata)]
        end
    end

    WebClient -->|Login| Cognito
    WebClient -->|HTTPS| ALB
    WebClient -->|Direct upload| S3
    WebClient -->|App traffic| Fargate

    ALB --> Fargate
    Fargate -->|Presigned URLs| S3
    Fargate <-->|App state| RDS
    Fargate -->|Orchestration / LLM| AgentCore

    AgentCore -->|Invoke| Claude
    AgentCore -->|Invoke| Gemini
    AgentCore <-->|Read / write| RDS
    Claude -->|Artifacts| S3

    S3 -->|Enqueue| SQS
    SQS -->|Task| Whisper
    SQS -->|Task| HybridASR
    Whisper -->|Raw transcript| S3
    HybridASR -->|Verbatim| S3
    Whisper -->|Trigger| LambdaDir
    HybridASR -->|Trigger| LambdaDir

    S3 -->|Artifacts + ASR outputs| TxnEng
    RDS -->|Job metadata| TxnEng
    LambdaDir -->|Diarization + speakers| TxnEng

    TxnEng -->|Persist job / speakers| RDS
    TxnEng -->|Unified job state / metadata| Gemini
    TxnEng -->|UI refresh • results loop| AgentCore

    classDef securityStyle fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#1f2937;
    classDef llmStyle fill:#EDE9FE,stroke:#7C3AED,stroke-width:2px,color:#1f2937;
    classDef asrStyle fill:#D1FAE5,stroke:#059669,stroke-width:2px,color:#1f2937;
    classDef txnStyle fill:#E0F2FE,stroke:#0284C7,stroke-width:2px,color:#1f2937;
    classDef aws fill:#FF9900,stroke:#232F3E,stroke-width:2px,color:white;
    classDef storage fill:#3F8624,stroke:#232F3E,stroke-width:2px,color:white;
    classDef edge fill:#8C4FFF,stroke:#232F3E,stroke-width:2px,color:white;
    classDef db fill:#336699,stroke:#232F3E,stroke-width:2px,color:white;
    classDef ext fill:#1DA1F2,stroke:#232F3E,stroke-width:2px,color:white;

    class Cognito,Sec securityStyle;
    class AgentCore,Claude,Gemini llmStyle;
    class Whisper,HybridASR,LambdaDir asrStyle;
    class TxnEng txnStyle;
    class ALB edge;
    class Fargate aws;
    class S3 storage;
    class RDS db;
    class SQS aws;
```

### 3. Data & Application Flow Diagram

Lifecycle: upload (up to 2 GB) → S3 ObjectCreated → Lambda enqueue to Job Queue FIFO → dual ASR → diarization → transcription processing engine (merge + jargon + PII masking) → **refined transcript + structured notes** → **in-app features** (transcript, minutes, assistant, exports, job status). _AgentCore and RDS remain in §2 infrastructure view._

```mermaid
%%{init: {'flowchart': {'curve': 'linear'}}}%%
flowchart TD
   Client["User uploads audio<br/>any format, up to 2 GB"] -->|Presigned URL upload| S3Upload[Amazon S3]

   S3Upload -->|ObjectCreated| EnqueueLambda[Lambda enqueue handler]
   EnqueueLambda -->|Push job| Queue["Job Queue FIFO (SQS)"]

   Queue -->|Task| E2E["Whisper E2E ASR<br/>EC2 GPU raw transcription"]
   Queue -->|Parallel task| Hybrid["Fargate Hybrid ASR<br/>high-verbatim Cantonese path"]

   E2E -->|Save transcript| Raw[Raw transcript in S3]
   Hybrid -->|Save transcript| Verbatim[Verbatim transcript in S3]

   E2E -->|Post-ASR trigger| Diarization["Lambda speaker diarization<br/>15+ speakers, fine-tunable"]
   Hybrid -->|Post-ASR trigger| Diarization

   Raw --> Txn["Transcription processing engine<br/>merge Whisper + Hybrid + diarization"]
   Verbatim --> Txn
   Diarization -->|Speaker separation| Txn

   Jargon["Jargon library<br/>per user / department"] --> Txn
   Txn -->|PII Data Masking workflow| PIIMask[Specialized PII masking LLM step]
   PIIMask --> Refined[Refined transcript + structured notes]

   Refined --> AppTranscript["App: interactive transcript<br/>clickable timestamps"]
   Refined --> AppMinutes["App: minutes & action items"]
   Refined --> AppAssistant["App: AI meeting assistant"]
   Refined --> AppExport["App: export .txt / .docx<br/>team workspace sharing"]
   Refined --> AppStatus["App: real-time job status"]
```

---

## 4. 申訴管理系統架構圖（AI 統一視野）

**現況挑戰：** 申訴資料散落各處，領導層缺乏統一實時視野，難以掌握服務質素與跟進情況。

**解決方案：** AI 打造統一視野，把零散申訴變成可即時觀察的服務質素全貌——從被動接收申訴，升級為主動聆聽服務質素，讓領導層即時掌握全貌並快速應對。

```mermaid
%%{init: {'flowchart': {'curve': 'linear'}}}%%
flowchart LR

    subgraph 渠道["申訴輸入渠道"]
        direction TB
        N1["網絡 / 線上數據"]
        N2["服務熱線（語音）"]
        N3["服務聊天機器人"]
        N4["內部渠道"]
        AG1["人工智能爬取代理"]
        AG2["人工智能轉錄代理"]
        AG3["人工智能整合代理"]
        N1 --> AG1
        N2 --> AG2
        N3 --> AG3
        N4 --> AG3
    end

    CDI(("整合多渠道申訴資料"))
    AC(("人工智能分析按問題性質、嚴重程度\n進行智能分類 （包含歷史申訴理解、情感分析等）"))

    AG1 & AG2 & AG3 --> CDI
    CDI --> AC

    subgraph 洞察層["領導層洞察（統一實時視野）"]
        IG(("問題總結與警示 "))
        DASH(("個案跟進並迅速應對\n關鍵指標看板清楚顯示整體情況"))
        IG --> DASH
    end

    subgraph 查詢層["大語言模型即時查詢"]
        LLAG["人工智能大語言模型代理\n即時查詢數據走向"]
    end

    subgraph 執行層["個案執行與分流"]
        RE{"個案解決及升級\n按預設工作流程\n判斷下一步行動"}
        DIST(("分發至\n相關部門處理"))
        ACT["採取行動"]
        RE --> DIST --> ACT
    end

    AC -->|"生成洞察"| IG
    AC -->|"關鍵指標看板"| DASH
    AC -->|"觸發個案處理"| RE
    DASH --> LLAG

    classDef source fill:#FED7AA,stroke:#EA580C,stroke-width:2px,color:#1f2937;
    classDef agent fill:#FEF3C7,stroke:#D97706,stroke-width:2px,color:#1f2937;
    classDef main fill:#CCFBF1,stroke:#0D9488,stroke-width:2px,color:#1f2937;
    classDef insight fill:#BAE6FD,stroke:#0284C7,stroke-width:2px,color:#1f2937;
    classDef decision fill:#FDE68A,stroke:#D97706,stroke-width:2px,color:#1f2937;
    classDef action fill:#D1FAE5,stroke:#059669,stroke-width:2px,color:#1f2937;

    class N1,N2,N3,N4 source;
    class AG1,AG2,AG3,LLAG agent;
    class CDI,AC main;
    class IG,DASH,DIST insight;
    class RE decision;
    class ACT action;
```

---

## Open questions (align with your program office)

1. **Real-time UX:** Should live Q&A and transcript updates use **SSE**, **WebSocket behind ALB**, or **short polling** only?
2. **Transcription engine:** Confirm **compute** (Fargate vs Lambda) and whether it **pulls from S3** for artifacts or only **event-driven** merges from workers.
3. **Gemini path:** Confirm **100% Bedrock-routed Gemini** (for Bedrock logging) vs any **direct Google API** from AgentCore runtime for the same use cases.
4. **Model routing policy:** Confirm Pro/Fast routing thresholds (latency, token budget, confidence) and when AgentCore escalates Fast → Pro automatically.

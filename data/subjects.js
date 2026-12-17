// 科目一覧。ファイル名・変数名・表示順を管理します。
// 科目を追加するときはこの配列に追記し、対応するJSをdataフォルダに置きます。
window.STUDY_SUBJECTS = [
  {
    "id": "nutrition",
    "file": "nutrition.js",
    "global": "NUTRITION_DATA",
    "examFillChoices": {
      "nutrition-01-confirm-0": [
        [
          "栄養素",
          "消化酵素",
          "ホルモン",
          "代謝産物"
        ]
      ],
      "nutrition-01-confirm-1": [
        [
          "炭水化物、たんぱく質、脂質、ビタミン、ミネラル",
          "炭水化物、たんぱく質、脂質、水、食物繊維",
          "炭水化物、脂質、ビタミン、水、ミネラル",
          "たんぱく質、脂質、ビタミン、ミネラル、食物繊維"
        ]
      ],
      "nutrition-01-confirm-10": [
        [
          "グルコース（ぶどう糖）、フルクトース（果糖）、ガラクトース",
          "グルコース（ぶどう糖）、スクロース、マルトース",
          "フルクトース（果糖）、ラクトース、スクロース",
          "ガラクトース、デンプン、グリコーゲン"
        ]
      ],
      "nutrition-02-confirm-3": [
        [
          "グリコーゲン",
          "セルロース",
          "スクロース",
          "マルトース"
        ]
      ]
    }
  },
  {
    "id": "public_health",
    "file": "public_health.js",
    "global": "PUBLIC_HEALTH_DATA"
  },
  {
    "id": "food_science_1",
    "file": "food_science_1.js",
    "global": "FOOD_SCIENCE_1_DATA",
    "examFillChoices": {
      "food_science_1-03-confirm-4": [
        [
          "玄米",
          "白米",
          "もち米",
          "精白麦"
        ],
        [
          "白米",
          "玄米",
          "もち米",
          "精白麦"
        ],
        [
          "ビタミンB1",
          "ビタミンC",
          "ビタミンA",
          "ビタミンD"
        ],
        [
          "ビタミンC",
          "ビタミンB1",
          "ビタミンA",
          "ビタミンD"
        ]
      ]
    }
  },
  {
    "id": "food_science_2",
    "file": "food_science_2.js",
    "global": "FOOD_SCIENCE_2_DATA"
  }
];

module.exports = (sequelize, DataTypes) => {
    const surveyAnswers = sequelize.define('survey_answers',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        user_id:{
            type: DataTypes.INTEGER,
            allowNull: false,
            references:{
                model: 'users',
                key: 'id'
            }
        },
        question_id:{
            type: DataTypes.INTEGER,
            allowNull: false,
            references:{
                model: 'survey_questions',
                key: 'id'
            }
        },
        answer_text: {
            type: DataTypes.TEXT
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    surveyAnswers.associate = (models) => {
        surveyAnswers.belongsTo(models.users, { 
            foreignKey: "user_id"
        });

        surveyAnswers.belongsTo(models.surveyQuestions, { 
            foreignKey: "question_id"
        });
    };

    return surveyAnswers;
}
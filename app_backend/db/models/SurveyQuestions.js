module.exports = (sequelize, DataTypes) => {
    const surveyQuestions = sequelize.define('survey_questions',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        question_text: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        type: {
            type: DataTypes.ENUM("text", "textarea", "select", "checkbox", "radio"),
            allowNull: false
        },
        options:{
            type: DataTypes.JSON,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        restrictions: {
            type: DataTypes.JSON
        }
    }, {
        underscored: true,
        timestamps: true,
    });

    surveyQuestions.associate = (models) => {
        surveyQuestions.hasMany(models.surveyAnswers, { 
            foreignKey: "question_id"
        });
    };

    return surveyQuestions;
}
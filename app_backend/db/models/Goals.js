module.exports = (sequelize,DataTypes) => {
    const goals = sequelize.define('goals',{
        id :{
            type : DataTypes.INTEGER,
            autoIncrement : true,
            primaryKey :true
        },
        user_id:{
            type :DataTypes.INTEGER,
            allowNull : false,
            references : {
                model : 'users',
                key : 'id'
            }
        },
        goal:{
            type :DataTypes.TEXT,
            allowNull :false
        },
        


    }, {
        underscored: true,
        timestamps: true,
    });
        goals.associate = (models) => {
        goals.belongsTo(models.users, {
            foreignKey: "user_id",
        });

    };
    return goals;
};
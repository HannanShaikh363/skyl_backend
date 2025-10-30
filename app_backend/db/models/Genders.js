const { DataTypes } = require("sequelize");
const { sequelize } = require(".");

module.exports= (sequelize,DataTypes)=> {
    const genders = sequelize.define('genders',{
         id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        name: {
            type: DataTypes.STRING(50),
            allowNull: false
        }, 
        gender_code: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }
    },{
        underscored: true,
        timestamps: true,
    });
     genders.associate = (models) => {
        genders.hasMany(models.products, {
            foreignKey: "gender_id",
            as: "products"
        });
     };
    return genders;
};
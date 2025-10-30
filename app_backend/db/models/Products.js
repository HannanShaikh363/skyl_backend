const { DataTypes } = require("sequelize");

module.exports = (Sequelize,DataTypes) => {
    const products = Sequelize.define('products',{
        id:{
            type:DataTypes.INTEGER,
            autoIncrement:true,
            primaryKey:true
        },
        sku:{
            type:DataTypes.STRING(50),
            allowNull: false
        },
        name:{
            type:DataTypes.STRING(50),
            allowNull:false
        },
        description:{
            type:DataTypes.TEXT,
            allowNull:true
        },
        collection_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            reference:{
                model:'collections',
                key: 'id'
            }
        },
        category_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            reference:{
                model:'categories',
                key:'id'
            }
        },
        stock:{
            type:DataTypes.INTEGER,
            allowNull:false,
        },
        images:{
            type:DataTypes.JSON,
            allowNull:true
        },
        status:{
            type:DataTypes.BOOLEAN,
            allowNull:false,
            defaultValue: true
        },
        base_price:{
            type:DataTypes.FLOAT,
            allowNull:false,
            defaultValue:0  
        },
        factory_id:{
             type:DataTypes.INTEGER,
            allowNull:false,
            reference:{
                model:'factories',
                key:'id'
            }
        },
        gender_id:{
            type:DataTypes.INTEGER,
            allowNull:true,
            reference:{
                model:'genders',
                key:'id'
            }
        }
     
    },{
         underscored: true,
        timestamps: true,
    });
     products.associate = (models) => {
    products.belongsTo(models.collections, { foreignKey: "collection_id", as: "collection" });
    products.belongsTo(models.factories, { foreignKey: "factory_id", as: "factory" });
    products.belongsTo(models.genders, { foreignKey: "gender_id", as: "gender" });
    products.belongsTo(models.categories, { foreignKey: "category_id", as: "category" });
    products.hasMany(models.productDetails,{foreignKey:'product_id',as:'product_details'}); 
    products.hasMany(models.orderFeedbacks,{foreignKey:'product_id',as:'orderFeedback'}); 
    // products.hasMany(models.orderProducts, {foreignKey: "product_id", as: "orderProducts" });
};
    return products;
};
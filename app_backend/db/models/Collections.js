module.exports =  (sequelize,DataTypes) => {
    const collections = sequelize.define('collections',{
        id:{
            type :DataTypes.INTEGER,
            autoIncrement:  true,
            primaryKey :true
        },
        name : {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        logo : {
            type :DataTypes.TEXT
        },
        is_active :{
            type: DataTypes.BOOLEAN,
            defaultValue :true
        }
    }, {
        underscored: true,
        timestamps: true,
    });
    collections.associate = (models) => {   
        collections.hasMany(models.categories,{
            foreignKey: "collection_id",
            as: "categories"
        });
        collections.hasMany(models.products,{
            foreignKey: "collection_id",
            as: "products"
        });
        collections.belongsToMany(models.factories,{
             through: models.factoryCollections,
            foreignKey: "collection_id",
            otherKey: "factory_id",
            as: "factories"
        });
        collections.hasMany(models.orders, { foreignKey: "collection_id", as: "orders" });

    };
    return collections;
}